'use client'

import Link from 'next/link'
import { useState, useTransition } from 'react'
import { votar, type Conteos } from '@/app/acciones'
import { categoria } from '@/lib/categorias'
import type { EventoPublico } from '@/lib/eventos'
import { ETIQUETA_ESTADO, estadoEvento, haceCuanto, type Estado } from '@/lib/reglas'
import { Icono, IconoCategoria, TRAZOS } from './Icono'
import { Localizador } from './Silueta'

// Letra del apodo sobre uno de 6 tonos apagados, siempre el mismo para el mismo apodo.
export function Avatar({ apodo, grande }: { apodo: string; grande?: boolean }) {
  let h = 0
  for (const c of apodo) h = (h * 31 + c.codePointAt(0)!) % 6
  return (
    <span className={`avatar av-${h} ${grande ? 'avatar-grande' : ''}`} aria-hidden="true">
      {[...apodo][0]?.toUpperCase()}
    </span>
  )
}

// Fecha fija en hora de Chile: igual en servidor y navegador, para no romper la hidratación.
const fechaCL = (iso: string) => new Date(iso).toLocaleString('es-CL', { timeZone: 'America/Santiago', dateStyle: 'long', timeStyle: 'short' })
export const Hora = ({ iso, ahora }: { iso: string; ahora: number }) => (
  <time dateTime={iso} title={fechaCL(iso)}>
    {haceCuanto(iso, ahora)}
  </time>
)

export const EstadoPill = ({ estado }: { estado: Estado }) => (
  <span className={`pill estado-${estado}`}>
    {estado === 'sin_confirmar' ? <span className="punto-hueco" aria-hidden="true" /> : estado !== 'expirado' && <Icono d={TRAZOS.visto} tam={16} />}
    {ETIQUETA_ESTADO[estado]}
  </span>
)

type Props = {
  evento: EventoPublico
  ahora: number
  sesion: boolean
  base: string // URL pública de la web, para compartir
  volver: string // a dónde regresar tras entrar
  alVotar: (id: string, voto: Conteos) => void
  nueva?: boolean // recién mostrada con "Ver N publicaciones nuevas"
}

// La publicación del muro y de la ficha: un solo componente.
export function Publicacion({ evento: e, ahora, sesion, base, volver, alVotar, nueva }: Props) {
  const [error, setError] = useState('')
  const [enviando, iniciar] = useTransition()
  const estado = estadoEvento(e, ahora)
  const activa = estado !== 'resuelto' && estado !== 'expirado'
  const cat = categoria(e.categoria)
  const titulo = `${cat?.etiqueta}${e.referencia ? `: ${e.referencia}` : ''}`
  const puedeVotar = activa && !e.esMia
  const entrar = `/entrar?volver=${encodeURIComponent(volver)}`

  function votarAhora(tipo: 'confirma' | 'desmiente') {
    iniciar(async () => {
      const datos = new FormData()
      datos.set('evento', e.id)
      datos.set('voto', e.miVoto === tipo ? 'quitar' : tipo) // tocar el voto propio lo quita
      const r = await votar(null, datos)
      setError(r?.error ?? '')
      if (r?.voto) alVotar(e.id, r.voto)
    })
  }

  const boton = (tipo: 'confirma' | 'desmiente', texto: string, n: number, icono: string) => {
    const nombre = `${texto}: ${n} ${n === 1 ? 'persona' : 'personas'}`
    const clase = `accion accion-${tipo}`
    const contenido = (
      <>
        <Icono d={icono} tam={20} />
        <span className="lbl">{texto}</span>
        <b>{n}</b>
      </>
    )
    if (!puedeVotar)
      return (
        <span className={`${clase} accion-fija`} role="group" aria-label={nombre}>
          {contenido}
        </span>
      )
    if (!sesion)
      return (
        <Link href={entrar} className={clase} aria-label={`${nombre}. Entra para votar`}>
          {contenido}
        </Link>
      )
    return (
      <button type="button" className={clase} aria-pressed={e.miVoto === tipo} aria-label={nombre} disabled={enviando} onClick={() => votarAhora(tipo)}>
        {contenido}
      </button>
    )
  }

  return (
    <article className={`pub cat-${e.categoria} ${activa ? '' : 'cerrada'} ${nueva ? 'pub-nueva' : ''}`} aria-label={`Publicación de ${e.apodo}: ${titulo}`}>
      <header className="pub-cab">
        <span className="disco" aria-hidden="true">
          <IconoCategoria id={e.categoria} tam={24} />
        </span>
        <div className="pub-quien">
          <p className="pub-cat">{cat?.etiqueta}</p>
          <p className="pub-meta">
            {e.apodo} · <Hora iso={e.creadoEn} ahora={ahora} />
            {e.esEjemplo && <span className="etiqueta">Ejemplo</span>}
          </p>
        </div>
        <EstadoPill estado={estado} />
      </header>
      <p className="pub-texto">{e.texto}</p>
      <Link href={`/mapa?aviso=${e.id}`} className="lugar">
        <Localizador lat={e.lat} lng={e.lng} />
        <span className="lugar-texto">
          <b>{e.referencia ?? 'Ver zona'}</b>
          <small>Ver en el mapa</small>
        </span>
        <Icono d={TRAZOS.flecha} tam={18} />
      </Link>
      <div className="pub-acciones">
        <div className="duo">
          {boton('confirma', 'Lo vi', e.confirmaciones, TRAZOS.visto)}
          {boton('desmiente', 'No es así', e.desmentidos, TRAZOS.no)}
        </div>
        <Link href={`/evento/${e.id}#comentarios`} className="accion accion-suelta" aria-label={`Comentar: ${e.comentarios} ${e.comentarios === 1 ? 'comentario' : 'comentarios'}`}>
          <Icono d={TRAZOS.comentario} tam={20} />
          <b>{e.comentarios}</b>
        </Link>
        <a
          className="accion accion-suelta"
          href={`https://wa.me/?text=${encodeURIComponent(`${titulo} (Nogales Seguro). ${base}/evento/${e.id}`)}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Compartir por WhatsApp"
        >
          <Icono d={TRAZOS.whatsapp} tam={20} />
        </a>
      </div>
      <p className="msg msg-error" role="alert">
        {error}
      </p>
    </article>
  )
}

// Para la ficha: guarda los conteos que devuelve el servidor tras votar.
export function PublicacionFicha(props: Omit<Props, 'alVotar' | 'volver'> & { volver?: string }) {
  const [e, setE] = useState(props.evento)
  return <Publicacion {...props} evento={e} volver={props.volver ?? `/evento/${e.id}`} alVotar={(_, v) => setE((x) => ({ ...x, ...v }))} />
}
