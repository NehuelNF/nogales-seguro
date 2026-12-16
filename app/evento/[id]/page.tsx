import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { agregarActualizacion, denunciar, resolverEvento } from '@/app/acciones'
import { Boton, Formulario } from '@/components/Formulario'
import Mapa from '@/components/Mapa'
import { Avatar, Hora, PublicacionFicha } from '@/components/Publicacion'
import { categoria } from '@/lib/categorias'
import { entorno } from '@/lib/env'
import { listarActualizaciones, obtenerEvento } from '@/lib/eventos'
import { esUuid, estadoEvento } from '@/lib/reglas'
import { esAdmin, usuarioActual } from '@/lib/sesion'

type Props = { params: Promise<{ id: string }> }

// Una publicación oculta no existe para el público: ni ficha ni metadatos.
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  const e = esUuid(id) ? await obtenerEvento(id, null) : null
  if (!e) return { title: 'Publicación no encontrada' }
  const titulo = `${categoria(e.categoria)?.etiqueta}${e.referencia ? `: ${e.referencia}` : ''}`
  const descripcion = e.texto.length > 160 ? `${e.texto.slice(0, 157)}…` : e.texto
  return {
    title: titulo,
    description: descripcion,
    // Al definir openGraph aquí se pierde la imagen del layout, por eso se repite.
    openGraph: { title: `${titulo} · Nogales Seguro`, description: descripcion, type: 'article', url: `/evento/${e.id}`, images: [{ url: '/opengraph-image', width: 1200, height: 630 }] },
  }
}

export default async function Ficha({ params }: Props) {
  const { id } = await params
  if (!esUuid(id)) notFound()
  const usuario = await usuarioActual()
  const e = await obtenerEvento(id, usuario?.id ?? null)
  if (!e) notFound()
  const comentarios = await listarActualizaciones(id)

  const ahora = Date.now()
  const estado = estadoEvento(e, ahora)
  const activa = estado !== 'resuelto' && estado !== 'expirado'
  const puedeEscribir = !!usuario && !usuario.bloqueado
  const puedeResolver = activa && puedeEscribir && (e.esMia || esAdmin(usuario))
  const titulo = `${categoria(e.categoria)?.etiqueta}${e.referencia ? `: ${e.referencia}` : ''}`
  const volver = encodeURIComponent(`/evento/${e.id}`)

  return (
    <div className="pagina ficha">
      <p>
        <Link href="/">← Volver al inicio</Link>
      </p>
      <h1 className="solo-lectores">{titulo}</h1>
      {/* key: si el servidor trae conteos nuevos (por ejemplo tras comentar), la publicación se reinicia con ellos */}
      <PublicacionFicha key={`${e.confirmaciones}-${e.desmentidos}-${e.comentarios}-${e.resueltoEn}`} evento={e} ahora={ahora} sesion={!!usuario} base={entorno('BETTER_AUTH_URL')} />

      <Mapa etiqueta="Zona aproximada de la publicación" marcadores={[{ id: e.id, lat: e.lat, lng: e.lng, categoria: e.categoria, titulo }]} zona={{ lat: e.lat, lng: e.lng }} centro={[e.lat, e.lng]} zoom={15} scrollWheelZoom={false} sinArrastreTactil className="mapa-ficha" />
      <p className="ayuda">Zona aproximada (unos 100 metros). No es el punto exacto.</p>

      {puedeResolver && (
        <section aria-labelledby="t-res" className="tarjeta">
          <h2 id="t-res">¿Ya pasó?</h2>
          <Formulario accion={resolverEvento}>
            <input type="hidden" name="evento" value={e.id} />
            <Boton className="btn btn-sec">Marcar como resuelta</Boton>
          </Formulario>
        </section>
      )}

      <section aria-labelledby="t-com" id="comentarios" className="tarjeta">
        <h2 id="t-com">Comentarios ({comentarios.length})</h2>
        {comentarios.length === 0 ? (
          <p>Todavía no hay comentarios.</p>
        ) : (
          <ul className="comentarios">
            {comentarios.map((a) => (
              <li key={a.id}>
                <Avatar apodo={a.apodo} />
                <div className="burbuja">
                  <p className="fila-meta">
                    <b>{a.apodo}</b> · <Hora iso={a.creadoEn} ahora={ahora} />
                  </p>
                  <p className="com-texto">{a.texto}</p>
                  {puedeEscribir && (
                    <details className="denunciar">
                      <summary>Denunciar este comentario</summary>
                      <Formulario accion={denunciar} className="denuncia">
                        <input type="hidden" name="tipo" value="actualizacion" />
                        <input type="hidden" name="id" value={a.id} />
                        <label className="campo">
                          <span>¿Qué pasa con esto?</span>
                          <input name="motivo" required minLength={3} maxLength={300} />
                        </label>
                        <Boton className="btn btn-sec">Enviar denuncia</Boton>
                      </Formulario>
                    </details>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
        {puedeEscribir && (
          <Formulario accion={agregarActualizacion} className="form-act">
            <input type="hidden" name="evento" value={e.id} />
            <label className="campo">
              <span>Escribe un comentario</span>
              <textarea name="texto" rows={3} required minLength={3} maxLength={300} />
              <small>Solo hechos. Sin nombres, patentes, teléfonos ni direcciones de personas.</small>
            </label>
            <Boton>Comentar</Boton>
          </Formulario>
        )}
        {!usuario && (
          <p>
            <Link href={`/entrar?volver=${volver}`}>Entra a tu cuenta</Link> para comentar.
          </p>
        )}
        {usuario?.bloqueado && <p>Tu cuenta está bloqueada: no puedes comentar.</p>}
      </section>

      {puedeEscribir && (
        <section aria-labelledby="t-den" className="tarjeta">
          <h2 id="t-den">¿Algo anda mal con esta publicación?</h2>
          <details className="denunciar">
            <summary>Denunciar esta publicación</summary>
            <Formulario accion={denunciar} className="denuncia">
              <input type="hidden" name="tipo" value="evento" />
              <input type="hidden" name="id" value={e.id} />
              <label className="campo">
                <span>¿Qué pasa con esta publicación?</span>
                <input name="motivo" required minLength={3} maxLength={300} />
                <small>Por ejemplo: acusa a una persona, tiene datos personales o es falsa.</small>
              </label>
              <Boton className="btn btn-sec">Enviar denuncia</Boton>
            </Formulario>
          </details>
        </section>
      )}
    </div>
  )
}
