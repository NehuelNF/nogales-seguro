import { cache } from 'react'
import { headers } from 'next/headers'
import { getAuth } from './auth.ts'
import { db } from './db.ts'

export type Usuario = { id: string; apodo: string; correo: string; rol: 'vecino' | 'admin'; bloqueado: boolean }

// Se lee el rol y el bloqueo desde la base en cada solicitud, nunca desde la sesión en caché.
export const usuarioActual = cache(async (): Promise<Usuario | null> => {
  const sesion = await getAuth().api.getSession({ headers: await headers() })
  if (!sesion) return null
  const { rows } = await db().query('select id, name, email, rol, bloqueado from "user" where id = $1', [sesion.user.id])
  const u = rows[0]
  return u ? { id: u.id, apodo: u.name, correo: u.email, rol: u.rol, bloqueado: u.bloqueado } : null
})

export const esAdmin = (u: Usuario | null) => !!u && u.rol === 'admin' && !u.bloqueado
