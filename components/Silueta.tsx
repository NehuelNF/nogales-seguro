import { CENTRO } from '@/lib/reglas'
import { SILUETA, puntoEn } from '@/lib/silueta'

const VB = `0 0 ${SILUETA.ancho} ${SILUETA.alto}`

// Se monta una sola vez en el layout; el resto de la página la reutiliza con <use>.
export function Siluetas() {
  return (
    <svg width="0" height="0" aria-hidden="true" focusable="false" style={{ position: 'absolute' }}>
      <symbol id="silueta" viewBox={VB}>
        <path d={SILUETA.d} />
      </symbol>
    </svg>
  )
}

// La silueta sola (estados vacíos, 404, error).
export function Silueta({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox={VB} aria-hidden="true" focusable="false">
      <use href="#silueta" />
    </svg>
  )
}

// Marca: la silueta con un punto de realce donde está el centro de la comuna.
export function Logo({ className }: { className?: string }) {
  const p = puntoEn(CENTRO[0], CENTRO[1])
  return (
    <svg className={className} viewBox={VB} aria-hidden="true" focusable="false">
      <use href="#silueta" />
      <circle cx={p.x} cy={p.y} r="9" className="logo-punto" />
    </svg>
  )
}

// Localizador: dónde cae la publicación dentro de la comuna, sin cargar mapas.
export function Localizador({ lat, lng }: { lat: number; lng: number }) {
  const p = puntoEn(lat, lng)
  return (
    <svg className="localizador" viewBox={VB} aria-hidden="true" focusable="false">
      <use href="#silueta" />
      <circle cx={p.x} cy={p.y} r="8" className="localizador-punto" />
    </svg>
  )
}
