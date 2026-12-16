import { listarEventos } from '@/lib/eventos'
import { usuarioActual } from '@/lib/sesion'

export const dynamic = 'force-dynamic'

// Público y sin cuenta. Solo apodos: nunca correo ni id del autor ni de otros votantes.
// `miVoto` y `esMia` salen de la sesión de quien consulta, por eso la respuesta es privada.
export async function GET(req: Request) {
  const p = new URL(req.url).searchParams
  const usuario = await usuarioActual()
  const eventos = await listarEventos(p.get('cerrados') === '1', usuario?.id ?? null, p.get('orden') === 'reciente')
  return Response.json({ ahora: Date.now(), eventos }, { headers: { 'Cache-Control': 'private, no-store' } })
}
