import { ImageResponse } from 'next/og'
import { CENTRO } from '@/lib/reglas'
import { SILUETA, puntoEn } from '@/lib/silueta'

export const alt = 'Nogales Seguro: publicaciones de vecinos de la comuna de Nogales'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default function Imagen() {
  const p = puntoEn(CENTRO[0], CENTRO[1])
  const ancho = 400
  const k = ancho / SILUETA.ancho
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', padding: 80, background: '#1E5B3A', color: '#fff' }}>
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1, paddingRight: 48 }}>
          <div style={{ fontSize: 96, fontWeight: 700 }}>Nogales Seguro</div>
          <div style={{ fontSize: 44, marginTop: 24 }}>Lo que está pasando en la comuna, contado por vecinos.</div>
          <div style={{ fontSize: 30, marginTop: 48, color: '#CFE3D5' }}>Versión de demostración. No reemplaza a los servicios de emergencia.</div>
        </div>
        <svg width={ancho} height={Math.round(SILUETA.alto * k)} viewBox={`0 0 ${SILUETA.ancho} ${SILUETA.alto}`}>
          <path d={SILUETA.d} fill="#fff" />
          <circle cx={p.x} cy={p.y} r="9" fill="#F2C14E" />
        </svg>
      </div>
    ),
    size,
  )
}
