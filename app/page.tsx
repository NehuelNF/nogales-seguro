import { Muro } from '@/components/Muro'
import { entorno } from '@/lib/env'
import { listarEventos } from '@/lib/eventos'
import { usuarioActual } from '@/lib/sesion'

export default async function Inicio() {
  const usuario = await usuarioActual()
  const eventos = await listarEventos(true, usuario?.id ?? null, true)
  return <Muro inicial={{ ahora: Date.now(), eventos }} sesion={!!usuario} base={entorno('BETTER_AUTH_URL')} />
}
