'use client'

import { Silueta } from '@/components/Silueta'

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="pagina pagina-angosta centrado">
      <Silueta className="vacio-silueta" />
      <h1>Algo salió mal</h1>
      <p>No pudimos cargar esta página. Puede ser un problema pasajero.</p>
      <button type="button" className="btn" onClick={reset}>
        Intentar de nuevo
      </button>
    </div>
  )
}
