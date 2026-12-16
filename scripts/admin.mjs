import pg from 'pg'
import { cargarEntorno } from './entorno.mjs'

const correo = process.argv[2]?.trim().toLowerCase()
if (!correo) {
  console.error('Uso: npm run admin -- correo@ejemplo.cl')
  process.exit(1)
}
const pool = new pg.Pool({ connectionString: cargarEntorno() })
try {
  const r = await pool.query(`update "user" set rol = 'admin' where email = $1`, [correo])
  if (r.rowCount) console.log(`${correo} ahora es admin.`)
  else {
    console.error(`No existe una cuenta con el correo ${correo}. Primero crea la cuenta en la web.`)
    process.exitCode = 1
  }
} catch (e) {
  console.error(e.message)
  process.exitCode = 1
} finally {
  await pool.end()
}
