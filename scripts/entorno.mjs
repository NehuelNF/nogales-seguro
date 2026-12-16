import os from 'node:os'
import path from 'node:path'

// Los datos van fuera del proyecto: la carpeta está en OneDrive y sincronizar una base corrompe archivos.
export const DIR_PG = path.join(os.homedir(), '.nogales-seguro', 'pg')
export const PUERTO_PG = 54329
export const URL_LOCAL = `postgres://postgres:postgres@127.0.0.1:${PUERTO_PG}/nogales`

// Carga .env.local y .env (sin pisar lo ya definido) y devuelve la base a usar.
export function cargarEntorno() {
  for (const f of ['.env.local', '.env']) {
    try {
      process.loadEnvFile(f)
    } catch (e) {
      if (e.code !== 'ENOENT') throw e
    }
  }
  return process.env.DATABASE_URL ?? URL_LOCAL
}
