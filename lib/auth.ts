import { betterAuth } from 'better-auth'
import { APIError } from 'better-auth/api'
import { db } from './db.ts'
import { entorno } from './env.ts'
import { validarApodo } from './reglas.ts'

const apodoValido = (name: unknown) => {
  const error = validarApodo(name)
  if (error) throw new APIError('BAD_REQUEST', { message: error })
}

export function opcionesAuth() {
  return {
    appName: 'Nogales Seguro',
    database: db(),
    secret: entorno('BETTER_AUTH_SECRET'),
    baseURL: entorno('BETTER_AUTH_URL'),
    trustedOrigins: process.env.NODE_ENV === 'production' ? [] : ['http://localhost:3000', 'http://127.0.0.1:3000'],
    // shortcut: sin verificación de correo (versión de demostración); exigirla antes del piloto con vecinos reales.
    emailAndPassword: { enabled: true, minPasswordLength: 10, maxPasswordLength: 128 },
    user: {
      additionalFields: {
        // input: false => nadie puede fijarlos al registrarse ni al actualizar su perfil; solo `npm run admin` y el panel.
        rol: { type: 'string' as const, required: false, defaultValue: 'vecino', input: false },
        bloqueado: { type: 'boolean' as const, required: false, defaultValue: false, input: false },
      },
    },
    databaseHooks: {
      user: {
        create: { before: async (u: { name?: unknown }) => void apodoValido(u.name) },
        update: { before: async (u: { name?: unknown }) => void (u.name !== undefined && apodoValido(u.name)) },
      },
      // Better Auth guardaría IP y navegador en cada sesión: aquí se dejan vacíos.
      session: { create: { before: async () => ({ data: { ipAddress: '', userAgent: '' } }) } },
    },
  }
}

let auth: ReturnType<typeof crear> | undefined
const crear = () => betterAuth(opcionesAuth())
export const getAuth = () => (auth ??= crear())
