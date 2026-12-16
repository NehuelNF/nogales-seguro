import fs from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import pg from 'pg'
import { cargarEntorno } from './entorno.mjs'

const DIR = 'db/migrations'

export async function migrar(pool) {
  const cli = await pool.connect()
  try {
    await cli.query('select pg_advisory_lock(727001)') // evita dos migraciones a la vez
    await cli.query('create table if not exists migraciones (nombre text primary key, aplicada_en timestamptz not null default now())')
    await cli.query('alter table migraciones enable row level security') // misma regla que el resto: sin políticas
    const hechas = new Set((await cli.query('select nombre from migraciones')).rows.map((r) => r.nombre))
    for (const f of (await fs.readdir(DIR)).filter((f) => f.endsWith('.sql')).sort()) {
      if (hechas.has(f)) continue
      const sql = await fs.readFile(path.join(DIR, f), 'utf8')
      try {
        await cli.query('begin')
        await cli.query(sql)
        await cli.query('insert into migraciones (nombre) values ($1)', [f])
        await cli.query('commit')
      } catch (e) {
        await cli.query('rollback')
        throw new Error(`Falló la migración ${f}: ${e.message}`, { cause: e })
      }
      console.log(`Migración aplicada: ${f}`)
    }
  } finally {
    await cli.query('select pg_advisory_unlock(727001)').catch(() => {})
    cli.release()
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const pool = new pg.Pool({ connectionString: cargarEntorno() })
  try {
    await migrar(pool)
    console.log('Base al día.')
  } catch (e) {
    console.error(e.message)
    process.exitCode = 1
  } finally {
    await pool.end()
  }
}
