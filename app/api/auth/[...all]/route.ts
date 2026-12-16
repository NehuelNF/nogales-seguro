import { toNextJsHandler } from 'better-auth/next-js'
import { getAuth } from '@/lib/auth'

// Se crea al primer uso para que `next build` no exija las variables de entorno.
const manejador = (req: Request) => toNextJsHandler(getAuth()).POST(req)
export const POST = manejador
export const GET = (req: Request) => toNextJsHandler(getAuth()).GET(req)
