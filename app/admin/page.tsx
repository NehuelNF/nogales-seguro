import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { cambiarBloqueo, descartarDenuncia, ocultar, restaurar } from '@/app/acciones'
import { Boton, Formulario } from '@/components/Formulario'
import { datosPanel } from '@/lib/admin'
import { categoria } from '@/lib/categorias'
import { haceCuanto } from '@/lib/reglas'
import { esAdmin, usuarioActual } from '@/lib/sesion'

export const metadata: Metadata = { title: 'Admin', robots: { index: false } }

type Fila = Record<string, any>

function Moderar({ tipo, id, oculto, motivo }: { tipo: 'evento' | 'actualizacion'; id: string; oculto: boolean; motivo?: string }) {
  return oculto ? (
    <Formulario accion={restaurar} className="fila-accion">
      <input type="hidden" name="tipo" value={tipo} />
      <input type="hidden" name="id" value={id} />
      <p className="fila-meta">Oculto. Motivo: {motivo}</p>
      <Boton className="btn btn-sec">Restaurar</Boton>
    </Formulario>
  ) : (
    <Formulario accion={ocultar} className="fila-accion">
      <input type="hidden" name="tipo" value={tipo} />
      <input type="hidden" name="id" value={id} />
      <label className="campo">
        <span>Motivo para ocultar</span>
        <input name="motivo" required minLength={3} maxLength={300} />
      </label>
      <Boton className="btn btn-sec">Ocultar</Boton>
    </Formulario>
  )
}

export default async function Admin() {
  const yo = await usuarioActual()
  if (!esAdmin(yo)) notFound() // para el resto, esta página no existe
  const { denuncias, eventos, actualizaciones, cuentas } = await datosPanel()
  const ahora = Date.now()

  return (
    <div className="pagina pagina-ancha">
      <h1>Panel de admin</h1>
      <p className="ayuda">Aquí se ven correos: no los compartas.</p>

      <section aria-labelledby="a-den" className="tarjeta">
        <h2 id="a-den">Denuncias pendientes ({denuncias.length})</h2>
        {denuncias.length === 0 && <p>No hay denuncias pendientes.</p>}
        <ul className="panel">
          {denuncias.map((d: Fila) => (
            <li key={d.id}>
              <p>
                <b>{d.evento_id ? 'Publicación' : 'Comentario'}</b>
                {d.categoria && `: ${categoria(d.categoria)?.etiqueta}`} · denuncia de {d.denunciante} · {haceCuanto(d.creado_en.toISOString(), ahora)}
              </p>
              <p className="cita">{d.texto}</p>
              <p>
                <b>Motivo:</b> {d.motivo}
              </p>
              {!d.oculto_en && d.ficha_id && <Link href={`/evento/${d.ficha_id}`}>Ver ficha</Link>}
              <Moderar tipo={d.evento_id ? 'evento' : 'actualizacion'} id={d.evento_id ?? d.actualizacion_id} oculto={!!d.oculto_en} />
              <Formulario accion={descartarDenuncia} className="fila-accion">
                <input type="hidden" name="id" value={d.id} />
                <Boton className="btn btn-sec">Descartar denuncia</Boton>
              </Formulario>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="a-ev" className="tarjeta">
        <h2 id="a-ev">Publicaciones recientes (incluye ocultas)</h2>
        <ul className="panel">
          {eventos.map((e: Fila) => (
            <li key={e.id}>
              <p>
                <b>{categoria(e.categoria)?.etiqueta}</b>
                {e.es_ejemplo && <span className="etiqueta">Ejemplo</span>} · {e.apodo} ({e.email}) · {haceCuanto(e.creado_en.toISOString(), ahora)}
              </p>
              <p className="cita">{e.texto}</p>
              {!e.oculto_en && <Link href={`/evento/${e.id}`}>Ver ficha</Link>}
              <Moderar tipo="evento" id={e.id} oculto={!!e.oculto_en} motivo={e.oculto_motivo} />
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="a-ac" className="tarjeta">
        <h2 id="a-ac">Comentarios recientes (incluye ocultos)</h2>
        {actualizaciones.length === 0 && <p>No hay comentarios.</p>}
        <ul className="panel">
          {actualizaciones.map((a: Fila) => (
            <li key={a.id}>
              <p>
                {a.apodo} ({a.email}) · {haceCuanto(a.creado_en.toISOString(), ahora)}
              </p>
              <p className="cita">{a.texto}</p>
              <Moderar tipo="actualizacion" id={a.id} oculto={!!a.oculto_en} motivo={a.oculto_motivo} />
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="a-cu" className="tarjeta">
        <h2 id="a-cu">Cuentas</h2>
        <ul className="panel">
          {cuentas.map((c: Fila) => (
            <li key={c.id}>
              <p>
                <b>{c.apodo}</b> ({c.email}) · {c.rol === 'admin' ? 'Admin' : 'Vecino'} · {c.bloqueado ? 'Bloqueada' : 'Activa'}
              </p>
              {c.id !== yo!.id && (
                <Formulario accion={cambiarBloqueo} className="fila-accion">
                  <input type="hidden" name="id" value={c.id} />
                  <input type="hidden" name="bloquear" value={c.bloqueado ? 'no' : 'si'} />
                  <Boton className="btn btn-sec">{c.bloqueado ? 'Desbloquear' : 'Bloquear'}</Boton>
                </Formulario>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
