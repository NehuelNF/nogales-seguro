'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { categoria } from '@/lib/categorias'
import type { EventoPublico } from '@/lib/eventos'
import { estadoEvento } from '@/lib/reglas'
import Mapa from './Mapa'

// Solo en pantallas anchas: en celular el mapa vive en su propia sección y aquí no se monta.
export function PanelMapa({ eventos, ahora }: { eventos: EventoPublico[]; ahora: number }) {
  const router = useRouter()
  const [ancho, setAncho] = useState(false)
  useEffect(() => {
    const q = matchMedia('(min-width: 1080px)')
    const f = () => setAncho(q.matches)
    f()
    q.addEventListener('change', f)
    return () => q.removeEventListener('change', f)
  }, [])
  if (!ancho) return null

  const activas = eventos.filter((e) => !['resuelto', 'expirado'].includes(estadoEvento(e, ahora)))
  const marcadores = activas.map((e) => ({ id: e.id, lat: e.lat, lng: e.lng, categoria: e.categoria, titulo: `${categoria(e.categoria)?.etiqueta}${e.referencia ? `: ${e.referencia}` : ''}` }))
  return (
    <aside className="panel-mapa" aria-labelledby="t-activas">
      <h2 id="t-activas">
        Activas ahora <span className="pill">{activas.length}</span>
      </h2>
      <div className="panel-mapa-caja">
        <Mapa etiqueta="Mapa de las publicaciones activas" marcadores={marcadores} alSeleccionar={(id) => router.push(`/evento/${id}`)} centro={[-32.708, -71.212]} zoom={11} scrollWheelZoom={false} />
      </div>
      <Link href="/mapa" className="btn btn-sec">
        Abrir el mapa completo
      </Link>
    </aside>
  )
}
