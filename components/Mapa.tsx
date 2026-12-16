'use client'

import { useEffect, useRef, useState } from 'react'
import type * as Leaflet from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { categoria } from '@/lib/categorias'
import { LIMITE } from '@/lib/limite'
import { CENTRO, COMUNA, redondear } from '@/lib/reglas'

const TILES = process.env.NEXT_PUBLIC_TILES_URL || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
const ATRIBUCION = '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>'
const COLOR_ZONA = '#1E5B3A'

export type Marcador = { id: string; lat: number; lng: number; categoria: string; titulo: string; apagado?: boolean }
type Punto = { lat: number; lng: number }

type Props = {
  etiqueta: string
  marcadores?: Marcador[]
  seleccionado?: string | null
  alSeleccionar?: (id: string) => void
  zona?: Punto | null // círculo de ~100 m
  punto?: Punto | null // modo editable: marcador arrastrable
  categoriaPunto?: string | null
  alElegirPunto?: (lat: number, lng: number) => void
  centro?: [number, number]
  zoom?: number
  zoomAngosto?: number // zoom inicial si el mapa mide menos de 600 px de ancho
  scrollWheelZoom?: boolean
  sinArrastreTactil?: boolean // en pantallas táctiles el dedo debe poder bajar la página
  className?: string
}

// El HTML del marcador se arma solo con constantes propias (id de categoría validado y trazos fijos),
// nunca con texto de usuarios: Leaflet interpreta estos strings como HTML. Los títulos van como atributo.
function pin(id: string, extra = '') {
  const c = categoria(id)
  return `<div class="pin cat-${c ? c.id : 'otro'}${extra}"><svg class="ico" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path d="${c ? c.icono : ''}"/></svg></div>`
}

export default function Mapa(props: Props) {
  const caja = useRef<HTMLDivElement>(null)
  const mapa = useRef<Leaflet.Map | null>(null)
  const capaMarcadores = useRef<Leaflet.LayerGroup | null>(null)
  const circulo = useRef<Leaflet.Circle | null>(null)
  const marcadorPunto = useRef<Leaflet.Marker | null>(null)
  const [L, setL] = useState<typeof Leaflet | null>(null)
  const reducir = useRef(false)
  const ultimo = useRef(props)
  useEffect(() => {
    ultimo.current = props
  })

  useEffect(() => {
    let cancelado = false
    let m: Leaflet.Map | undefined
    let ro: ResizeObserver | undefined
    import('leaflet').then((mod) => {
      if (cancelado || !caja.current) return
      const Lf: typeof Leaflet = (mod as unknown as { default?: typeof Leaflet }).default ?? mod
      reducir.current = matchMedia('(prefers-reduced-motion: reduce)').matches
      m = Lf.map(caja.current, {
        center: props.centro ?? CENTRO,
        zoom: props.zoomAngosto && caja.current.clientWidth < 600 ? props.zoomAngosto : (props.zoom ?? 11),
        minZoom: 10,
        scrollWheelZoom: props.scrollWheelZoom ?? true,
        dragging: !(props.sinArrastreTactil && matchMedia('(pointer: coarse)').matches),
        maxBounds: [
          [COMUNA.latMin - 0.06, COMUNA.lngMin - 0.06],
          [COMUNA.latMax + 0.06, COMUNA.lngMax + 0.06],
        ],
        zoomAnimation: !reducir.current,
        fadeAnimation: !reducir.current,
        markerZoomAnimation: !reducir.current,
      })
      Lf.tileLayer(TILES, { maxZoom: 19, attribution: ATRIBUCION }).addTo(m)
      m.attributionControl.setPrefix(false)
      // Fuera de la comuna se atenúa: anillo exterior enorme (cubre lo que se ve con maxBounds y minZoom) con la comuna como hueco.
      const [c0, c1] = CENTRO
      const mundo: [number, number][] = [[c0 - 5, c1 - 5], [c0 - 5, c1 + 5], [c0 + 5, c1 + 5], [c0 + 5, c1 - 5]]
      Lf.polygon([mundo, LIMITE], { stroke: false, fillColor: '#16211c', fillOpacity: 0.2, interactive: false }).addTo(m)
      Lf.polygon(LIMITE, { color: COLOR_ZONA, weight: 3, fill: false, interactive: false }).addTo(m)
      capaMarcadores.current = Lf.layerGroup().addTo(m)
      m.on('click', (e: Leaflet.LeafletMouseEvent) => ultimo.current.alElegirPunto?.(redondear(e.latlng.lat), redondear(e.latlng.lng)))
      ro = new ResizeObserver(() => m?.invalidateSize())
      ro.observe(caja.current)
      mapa.current = m
      setL(Lf)
    })
    return () => {
      cancelado = true
      ro?.disconnect()
      m?.remove()
      mapa.current = capaMarcadores.current = circulo.current = marcadorPunto.current = null
      setL(null)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- el mapa se crea una sola vez; el resto se sincroniza en los efectos de abajo
  }, [])

  useEffect(() => {
    const capa = capaMarcadores.current
    if (!L || !capa) return
    capa.clearLayers()
    for (const mk of props.marcadores ?? []) {
      const sel = mk.id === props.seleccionado
      const tam = sel ? 44 : 34
      L.marker([mk.lat, mk.lng], {
        icon: L.divIcon({ className: '', html: pin(mk.categoria, (sel ? ' sel' : '') + (mk.apagado ? ' apagado' : '')), iconSize: [tam, tam], iconAnchor: [tam / 2, tam / 2] }),
        title: mk.titulo,
        alt: mk.titulo,
        keyboard: false, // la lista es la alternativa de teclado; así el mapa no suma decenas de paradas con Tab
        zIndexOffset: sel ? 1000 : 0,
      })
        .on('click', () => ultimo.current.alSeleccionar?.(mk.id))
        .addTo(capa)
    }
  }, [L, props.marcadores, props.seleccionado])

  useEffect(() => {
    const sel = ultimo.current.marcadores?.find((x) => x.id === props.seleccionado)
    if (L && mapa.current && sel) mapa.current.panTo([sel.lat, sel.lng], { animate: !reducir.current })
  }, [L, props.seleccionado])

  useEffect(() => {
    if (!L || !mapa.current) return
    circulo.current?.remove()
    circulo.current = null
    if (props.zona)
      circulo.current = L.circle([props.zona.lat, props.zona.lng], { radius: 100, color: COLOR_ZONA, weight: 2, fillColor: COLOR_ZONA, fillOpacity: 0.18, interactive: false }).addTo(mapa.current)
  }, [L, props.zona?.lat, props.zona?.lng]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!L || !mapa.current) return
    const p = props.punto
    if (!p) {
      marcadorPunto.current?.remove()
      marcadorPunto.current = null
      return
    }
    const icono = L.divIcon({ className: '', html: pin(props.categoriaPunto ?? 'otro', ' sel'), iconSize: [44, 44], iconAnchor: [22, 22] })
    if (!marcadorPunto.current) {
      const mk = L.marker([p.lat, p.lng], { icon: icono, draggable: true, keyboard: false, title: 'Lugar del aviso. Arrástralo para moverlo.' }).addTo(mapa.current)
      mk.on('dragend', () => {
        const ll = mk.getLatLng()
        ultimo.current.alElegirPunto?.(redondear(ll.lat), redondear(ll.lng))
      })
      marcadorPunto.current = mk
    } else {
      marcadorPunto.current.setLatLng([p.lat, p.lng]).setIcon(icono)
    }
  }, [L, props.punto?.lat, props.punto?.lng, props.categoriaPunto]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className={`mapa-caja ${props.className ?? ''}`}>
      <div ref={caja} className="mapa" role="region" aria-label={props.etiqueta} />
      {props.alElegirPunto && (
        <button
          type="button"
          className="btn btn-sec mapa-centro"
          disabled={!L}
          onClick={() => {
            const c = mapa.current?.getCenter()
            if (c) props.alElegirPunto?.(redondear(c.lat), redondear(c.lng))
          }}
        >
          Poner el marcador en el centro del mapa
        </button>
      )}
    </div>
  )
}
