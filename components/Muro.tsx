'use client'

import Link from 'next/link'
import { useCallback, useMemo, useState } from 'react'
import type { Conteos } from '@/app/acciones'
import { CATEGORIAS } from '@/lib/categorias'
import type { EventoPublico } from '@/lib/eventos'
import { estadoEvento } from '@/lib/reglas'
import { Icono, IconoCategoria, TRAZOS } from './Icono'
import { PanelMapa } from './PanelMapa'
import { Publicacion } from './Publicacion'
import { Logo, Silueta } from './Silueta'
import { useSondeo } from './useSondeo'

type Datos = { ahora: number; eventos: EventoPublico[] }

export function Muro({ inicial, sesion, base }: { inicial: Datos; sesion: boolean; base: string }) {
  const [servidor, setServidor] = useState(inicial.eventos) // lo último que dijo el servidor
  const [visibles, setVisibles] = useState(() => new Set(inicial.eventos.map((e) => e.id))) // lo que la persona ya tiene delante
  const [recien, setRecien] = useState<Set<string>>(new Set()) // las que acaba de pedir ver: entran con una transición corta
  const [filtro, setFiltro] = useState('todo')
  const [fallo, setFallo] = useState(false)

  const cargar = useCallback(async () => {
    try {
      const r = await fetch('/api/eventos?cerrados=1&orden=reciente', { cache: 'no-store' })
      if (!r.ok) throw new Error(String(r.status))
      setServidor((await r.json()).eventos)
      setFallo(false)
    } catch {
      setFallo(true) // se conserva lo que ya estaba en pantalla
    }
  }, [])
  const ahora = useSondeo(cargar, inicial.ahora)

  // Conteos y estados se actualizan solos; lo que desaparece del servidor se quita; lo nuevo espera a que la persona lo pida.
  const lista = useMemo(() => servidor.filter((e) => visibles.has(e.id)), [servidor, visibles])
  const nuevas = servidor.filter((e) => !visibles.has(e.id)).length
  const mostradas = lista.filter((e) => {
    if (filtro === 'todo') return true
    if (filtro === 'activos') return !['resuelto', 'expirado'].includes(estadoEvento(e, ahora))
    return e.categoria === filtro
  })

  const alVotar = (id: string, v: Conteos) => setServidor((s) => s.map((e) => (e.id === id ? { ...e, ...v } : e)))
  const verNuevas = () => {
    setRecien(new Set(servidor.filter((e) => !visibles.has(e.id)).map((e) => e.id)))
    setVisibles(new Set(servidor.map((e) => e.id)))
  }
  const chips = [{ id: 'todo', etiqueta: 'Todo' }, { id: 'activos', etiqueta: 'Solo activos' }, ...CATEGORIAS.map((c) => ({ id: c.id, etiqueta: c.etiqueta }))]

  return (
    <>
      <section className="banda" aria-label="Publicar">
        <h1 className="solo-lectores">Publicaciones de Nogales</h1>
        <div className="banda-in">
          <Link href="/" className="marca banda-marca">
            <Logo className="logo" />
            <span>Nogales Seguro</span>
          </Link>
          <Link href="/reportar" className="compose">
            <Icono d={TRAZOS.mas} tam={22} />
            <span>¿Qué está pasando en Nogales?</span>
          </Link>
        </div>
        <svg className="cerros" viewBox="0 0 400 48" preserveAspectRatio="none" aria-hidden="true" focusable="false">
          <path className="cerro-1" d="M0 30 C40 8 80 6 130 22 C170 34 210 4 260 10 C310 16 350 30 400 14 V48 H0Z" />
          <path className="cerro-2" d="M0 40 C50 24 100 28 150 38 C200 48 240 22 290 28 C340 34 370 42 400 32 V48 H0Z" />
        </svg>
      </section>

      <div className="muro-pagina">
        <div className="muro">
          <div className="chips-caja">
            <div className="chips" role="group" aria-label="Filtrar publicaciones">
              {chips.map((c) => (
                <button key={c.id} type="button" className="chip" aria-pressed={filtro === c.id} onClick={() => setFiltro(c.id)}>
                  {CATEGORIAS.some((k) => k.id === c.id) && <IconoCategoria id={c.id} tam={18} />}
                  {c.etiqueta}
                </button>
              ))}
            </div>
          </div>

          <p className="msg msg-aviso" role="status">
            {fallo ? 'No pudimos actualizar. Te mostramos lo último que cargó.' : ''}
          </p>
          {nuevas > 0 && (
            <button type="button" className="btn nuevas" onClick={verNuevas}>
              Ver {nuevas} {nuevas === 1 ? 'publicación nueva' : 'publicaciones nuevas'}
            </button>
          )}

          {mostradas.length === 0 ? (
            <div className="vacio tarjeta">
              <Silueta className="vacio-silueta" />
              <p>
                {lista.length === 0 ? 'Todavía no hay publicaciones.' : 'No hay publicaciones con este filtro.'} Si ves algo en tu zona, publícalo para que los vecinos se enteren.
              </p>
              <Link href="/reportar" className="btn">
                Publicar
              </Link>
            </div>
          ) : (
            mostradas.map((e) => <Publicacion key={e.id} evento={e} ahora={ahora} sesion={sesion} base={base} volver="/" alVotar={alVotar} nueva={recien.has(e.id)} />)
          )}
        </div>
        <PanelMapa eventos={servidor} ahora={ahora} />
      </div>
    </>
  )
}
