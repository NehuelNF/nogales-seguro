// Un solo comando para desarrollar: PostgreSQL local + migraciones + ejemplos + next dev.
import { spawn, spawnSync } from 'node:child_process'
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import EmbeddedPostgres from 'embedded-postgres'
import pg from 'pg'
import { DIR_PG, PUERTO_PG, URL_LOCAL } from './entorno.mjs'
import { migrar } from './migrate.mjs'
import { sembrarSiNoHayVigentes } from './seed.mjs'

// BETTER_AUTH_SECRET aleatorio, guardado una sola vez en .env.local (Next lo carga solo).
const envLocal = fs.existsSync('.env.local') ? fs.readFileSync('.env.local', 'utf8') : ''
if (!/^BETTER_AUTH_SECRET=\S/m.test(envLocal)) {
  const secreto = crypto.randomBytes(32).toString('base64url')
  fs.appendFileSync('.env.local', `${envLocal && !envLocal.endsWith('\n') ? '\n' : ''}BETTER_AUTH_SECRET=${secreto}\n`)
  console.log('Creé BETTER_AUTH_SECRET en .env.local')
}

// shortcut: binarios de embedded-postgres importados por su paquete de plataforma (hoy solo Windows/Linux/Mac x64/arm64); mejorar si hace falta otra plataforma.
const plataforma = { win32: 'windows' }[process.platform] ?? process.platform
const bin = await import(`@embedded-postgres/${plataforma}-${process.arch}`)

const pgEmb = new EmbeddedPostgres({
  databaseDir: DIR_PG,
  port: PUERTO_PG,
  user: 'postgres',
  password: 'postgres',
  authMethod: 'scram-sha-256',
  onLog: (m) => /FATAL|PANIC/.test(String(m)) && console.error(String(m).trim()),
  onError: (e) => console.error(e),
})

const estado = () => spawnSync(bin.pg_ctl, ['status', '-D', DIR_PG], { encoding: 'utf8' }).status // 0 = corriendo
let propio = false // solo se apaga lo que arrancó este proceso
const pidViejo = path.join(DIR_PG, 'postmaster.pid')

if (estado() === 0) {
  console.log('PostgreSQL local ya estaba corriendo: lo reutilizo.')
} else {
  // Un cierre brusco deja el postmaster.pid; pg_ctl dice "no corre", así que es seguro quitarlo.
  if (fs.existsSync(pidViejo)) fs.rmSync(pidViejo)
  if (!fs.existsSync(path.join(DIR_PG, 'PG_VERSION'))) {
    fs.mkdirSync(path.dirname(DIR_PG), { recursive: true })
    console.log('Creando la base local en', DIR_PG)
    await pgEmb.initialise()
  }
  try {
    await pgEmb.start()
    propio = true
  } catch (e) {
    console.error(`No pude iniciar PostgreSQL en el puerto ${PUERTO_PG}. ¿Está ocupado por otro programa?`, e ?? '')
    process.exit(1)
  }
}

let apagada = false
async function apagarBase() {
  if (!propio || apagada) return
  apagada = true
  spawnSync(bin.pg_ctl, ['stop', '-D', DIR_PG, '-m', 'fast', '-w'], { stdio: 'ignore' }) // cierre ordenado, no a la fuerza
}
// embedded-postgres registra su propio cierre al salir (mata el proceso a la fuerza): se reemplaza por el ordenado.
pgEmb.stop = apagarBase

const admin = pgEmb.getPgClient('postgres', '127.0.0.1')
try {
  await admin.connect()
  const { rowCount } = await admin.query(`select 1 from pg_database where datname = 'nogales'`)
  if (!rowCount) await admin.query('create database nogales')
  await admin.end()
  const pool = new pg.Pool({ connectionString: URL_LOCAL })
  await migrar(pool)
  if (await sembrarSiNoHayVigentes(pool)) console.log('Cargué los eventos de ejemplo.')
  await pool.end()
} catch (e) {
  console.error('No pude preparar la base:', e.message)
  await apagarBase()
  process.exit(1)
}

const next = spawn(process.execPath, [path.join('node_modules', 'next', 'dist', 'bin', 'next'), 'dev', '-p', '3000'], {
  stdio: 'inherit',
  env: { ...process.env, DATABASE_URL: URL_LOCAL },
})

let cerrando = false
async function cerrar(codigo = 0) {
  if (cerrando) return
  cerrando = true
  if (next.exitCode === null) {
    // Ctrl+C ya le llegó a Next; si no sale solo, se cierra su árbol de procesos (solo los que lanzamos nosotros).
    await new Promise((r) => (next.once('exit', r), setTimeout(r, 3000)))
    if (next.exitCode === null)
      process.platform === 'win32' ? spawnSync('taskkill', ['/pid', String(next.pid), '/t', '/f'], { stdio: 'ignore' }) : next.kill('SIGTERM')
  }
  await apagarBase()
  process.exit(codigo)
}
next.on('exit', (c) => cerrar(c ?? 0))
for (const s of ['SIGINT', 'SIGTERM', 'SIGBREAK']) process.on(s, () => cerrar(0))
