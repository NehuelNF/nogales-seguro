import type { Metadata } from 'next'
import { Portada } from '@/components/Portada'
import { listarEventos, obtenerEvento } from '@/lib/eventos'
import { esUuid, estadoEvento } from '@/lib/reglas'
import { usuarioActual } from '@/lib/sesion'

export const metadata: Metadata = { title: 'Mapa' }

export default async function Mapa({ searchParams }: { searchParams: Promise<{ aviso?: string | string[] }> }) {
  const { aviso } = await searchParams
  const id = Array.isArray(aviso) ? aviso[0] : aviso
  const usuario = await usuarioActual()
  const ahora = Date.now()
  // Un aviso cerrado activa el filtro que incluye cerrados; uno inválido, oculto o muy antiguo se ignora.
  const pedido = esUuid(id) ? await obtenerEvento(id, null) : null
  const cerrados = !!pedido && ['resuelto', 'expirado'].includes(estadoEvento(pedido, ahora))
  const eventos = await listarEventos(cerrados, usuario?.id ?? null)
  const seleccionado = pedido && eventos.some((e) => e.id === pedido.id) ? pedido.id : null
  return <Portada inicial={{ ahora, eventos }} avisoInicial={seleccionado} cerradosInicial={cerrados} />
}
