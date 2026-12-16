import pg from 'pg'
import { entorno } from './env.ts'

// Un solo pool por proceso, también entre recargas del modo desarrollo.
const g = globalThis as unknown as { __pool?: pg.Pool }

export function db(): pg.Pool {
  return (g.__pool ??= new pg.Pool({ connectionString: entorno('DATABASE_URL'), max: 10 }))
}
