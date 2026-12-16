const produccion = () => process.env.NODE_ENV === 'production'

// Se lee al usarse (no al importar) para que `next build` no exija las variables.
export function entorno(nombre: 'DATABASE_URL' | 'BETTER_AUTH_SECRET' | 'BETTER_AUTH_URL'): string {
  const v = process.env[nombre]
  if (v) return v
  if (nombre === 'BETTER_AUTH_URL' && !produccion()) return 'http://localhost:3000'
  throw new Error(
    produccion()
      ? `Falta la variable de entorno ${nombre}. Defínela en el servidor (mira .env.example).`
      : `Falta ${nombre}. En desarrollo usa "npm run dev", que la crea sola.`,
  )
}
