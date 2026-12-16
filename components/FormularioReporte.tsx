'use client'

import { useActionState, useState } from 'react'
import { crearEvento } from '@/app/acciones'
import { CATEGORIAS } from '@/lib/categorias'
import { dentroDeComuna } from '@/lib/reglas'
import { IconoCategoria } from './Icono'
import { Boton, Enviando, enviar } from './Formulario'
import Mapa from './Mapa'

export function FormularioReporte() {
  const [res, ejecutar, pendiente] = useActionState(crearEvento, null)
  // Los valores viven en estado para no perderlos cuando el servidor rechaza el envío.
  const [cat, setCat] = useState('')
  const [texto, setTexto] = useState('')
  const [referencia, setReferencia] = useState('')
  const [punto, setPunto] = useState<{ lat: number; lng: number } | null>(null)
  const fuera = !!punto && !dentroDeComuna(punto.lat, punto.lng)

  return (
    <form onSubmit={(e) => enviar(e, ejecutar)} className="tarjeta">
      <Enviando.Provider value={pendiente}>
        <label className="campo campo-texto">
          <span className="legend">1. ¿Qué está pasando?</span>
          <textarea name="texto" placeholder="Ej.: Se ve humo en el cerro, hacia el norte." value={texto} onChange={(e) => setTexto(e.target.value)} rows={6} minLength={10} maxLength={500} required />
          <small>
            {[...texto].length}/500. Cuenta solo los hechos. No escribas nombres, patentes, RUT, teléfonos, correos ni direcciones de personas.
          </small>
        </label>

        <fieldset>
          <legend>2. Categoría</legend>
          <div className="cats">
            {CATEGORIAS.map((c) => (
              <label key={c.id} className={`cat-btn cat-${c.id}`}>
                <input type="radio" name="categoria" value={c.id} checked={cat === c.id} onChange={() => setCat(c.id)} required />
                <span>
                  <IconoCategoria id={c.id} tam={20} />
                  {c.etiqueta}
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend>3. ¿Dónde?</legend>
          <p className="ayuda">Toca el mapa para marcar el lugar, o usa el botón para dejar el marcador en el centro. Puedes arrastrarlo.</p>
          <Mapa
            etiqueta="Mapa para marcar el lugar de la publicación"
            punto={punto}
            zona={punto && !fuera ? punto : null}
            categoriaPunto={cat || 'otro'}
            alElegirPunto={(lat, lng) => setPunto({ lat, lng })}
            centro={[-32.731, -71.203]}
            zoom={14}
            scrollWheelZoom={false}
            className="mapa-reporte"
          />
          <input type="hidden" name="lat" value={punto?.lat ?? ''} />
          <input type="hidden" name="lng" value={punto?.lng ?? ''} />
          <p className="msg" role="status">
            {!punto && 'Todavía no marcaste el lugar.'}
            {punto && !fuera && 'Se publicará esta zona aproximada, no el punto exacto.'}
            {fuera && 'Ese punto está fuera de la comuna de Nogales. Muévelo dentro del límite marcado en verde.'}
          </p>
          <label className="campo">
            <span>Referencia del lugar (opcional)</span>
            <input name="referencia" value={referencia} onChange={(e) => setReferencia(e.target.value)} maxLength={100} autoComplete="off" />
            <small>Por ejemplo: &quot;cerca de la plaza&quot;. No pongas direcciones de casas.</small>
          </label>
        </fieldset>

        <p className="msg msg-error" role="alert">
          {res?.error}
        </p>
        <Boton className="btn btn-grande">Publicar</Boton>
      </Enviando.Provider>
    </form>
  )
}
