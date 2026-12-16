'use client'

import Link from 'next/link'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { CATEGORIAS, categoria } from '@/lib/categorias'
import { estadoEvento, haceCuanto } from '@/lib/reglas'
import type { EventoPublico } from '@/lib/eventos'
import { Icono, IconoCategoria, TRAZOS } from './Icono'
import Mapa, { type Marcador } from './Mapa'
import { EstadoPill } from './Publicacion'
import { Silueta } from './Silueta'
import { useSondeo } from './useSondeo'

type Datos = { ahora: number; eventos: EventoPublico[] }

export function Portada({ inicial, avisoInicial, cerradosInicial }: { inicial: Datos; avisoInicial: string | null; cerradosInicial: boolean }) {
  const [datos, setDatos] = useState(inicial)
  const [cerrados, setCerrados] = useState(cerradosInicial)
  const [filtro, setFiltro] = useState('')
  const [sel, setSel] = useState<string | null>(avisoInicial)
  const [fallo, setFallo] = useState(false)
  const elegida = inicial.eventos.find((e) => e.id === avisoInicial) // al llegar desde una publicación, el mapa parte cerca de ella
  const primera = useRef(true)
  const filas = useRef<Record<string, HTMLLIElement | null>>({})

  const cargar = useCallback(async () => {
    try {
      const r = await fetch(`/api/eventos?cerrados=${cerrados ? 1 : 0}`, { cache: 'no-store' })
      if (!r.ok) throw new Error(String(r.status))
      setDatos(await r.json())
      setFallo(false)
    } catch {
      setFallo(true) // se conserva lo que ya estaba en pantalla
    }
  }, [cerrados])

  useEffect(() => {
    if (primera.current) {
      primera.current = false
      return
    }
    cargar()
  }, [cargar])

  const ahora = useSondeo(cargar, inicial.ahora)
  useEffect(() => {
    if (avisoInicial) filas.current[avisoInicial]?.scrollIntoView({ block: 'nearest' })
  }, [avisoInicial])

  const visibles = useMemo(() => datos.eventos.filter((e) => !filtro || e.categoria === filtro), [datos, filtro])
  const marcadores = useMemo<Marcador[]>(
    () =>
      visibles.map((e) => ({
        id: e.id,
        lat: e.lat,
        lng: e.lng,
        categoria: e.categoria,
        titulo: `${categoria(e.categoria)?.etiqueta ?? 'Publicación'}${e.referencia ? `: ${e.referencia}` : ''}`,
        apagado: estadoEvento(e, ahora) === 'resuelto' || estadoEvento(e, ahora) === 'expirado',
      })),
    [visibles, ahora],
  )

  function elegir(id: string, desdeMapa = false) {
    setSel((actual) => (!desdeMapa && actual === id ? null : id))
    if (desdeMapa) filas.current[id]?.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }

  return (
    <div className="portada">
      <div className="portada-mapa">
        <Mapa etiqueta="Mapa de publicaciones de la comuna de Nogales" marcadores={marcadores} seleccionado={sel} centro={elegida ? [elegida.lat, elegida.lng] : [-32.708, -71.212]} zoom={elegida ? 15 : 12} zoomAngosto={elegida ? undefined : 11} alSeleccionar={(id) => elegir(id, true)} />
      </div>

      <section className="portada-lista" aria-labelledby="titulo-lista">
        <div className="filtros">
          <h1 id="titulo-lista">Mapa</h1>
          <label>
            <span>Categoría</span>
            <select value={filtro} onChange={(e) => setFiltro(e.target.value)}>
              <option value="">Todos</option>
              {CATEGORIAS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.etiqueta}
                </option>
              ))}
            </select>
          </label>
          <label className="check">
            <input type="checkbox" checked={cerrados} onChange={(e) => setCerrados(e.target.checked)} />
            <span>Incluir resueltos y vencidos</span>
          </label>
          <p className="msg msg-aviso" role="status">
            {fallo ? 'No pudimos actualizar. Te mostramos lo último que cargó.' : ''}
          </p>
        </div>

        {visibles.length === 0 ? (
          <div className="vacio">
            <Silueta className="vacio-silueta" />
            <p>
              {filtro || cerrados ? 'No hay publicaciones con este filtro.' : 'No hay publicaciones activas ahora.'} Si ves algo, <Link href="/reportar">publícalo</Link>.
            </p>
          </div>
        ) : (
          <ul className="lista">
            {visibles.map((e) => {
              const estado = estadoEvento(e, ahora)
              const cat = categoria(e.categoria)
              const activo = sel === e.id
              return (
                <li key={e.id} ref={(el) => void (filas.current[e.id] = el)} className={`fila cat-${e.categoria} ${activo ? 'activa' : ''} ${estado === 'resuelto' || estado === 'expirado' ? 'cerrada' : ''}`}>
                  <button type="button" aria-pressed={activo} onClick={() => elegir(e.id)}>
                    <span className="disco" aria-hidden="true">
                      <IconoCategoria id={e.categoria} />
                    </span>
                    <span className="fila-cuerpo">
                      <span className="fila-titulo">{cat?.etiqueta}</span>
                      {e.referencia && <span className="fila-ref">{e.referencia}</span>}
                      <span className="fila-meta">
                        {haceCuanto(e.creadoEn, ahora)} · Confirman {e.confirmaciones} · Desmienten {e.desmentidos}{' '}
                        {e.esEjemplo && <span className="etiqueta">Ejemplo</span>}
                      </span>
                    </span>
                    <EstadoPill estado={estado} />
                  </button>
                  {activo && (
                    <div className="fila-detalle">
                      <p>{e.texto}</p>
                      <Link href={`/evento/${e.id}`} className="btn btn-sec">
                        Ver la publicación <Icono d={TRAZOS.flecha} tam={18} />
                      </Link>
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </section>

    </div>
  )
}
