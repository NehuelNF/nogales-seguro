import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Icono, TRAZOS } from '@/components/Icono'
import { FormularioReporte } from '@/components/FormularioReporte'
import { usuarioActual } from '@/lib/sesion'

export const metadata: Metadata = { title: 'Publicar' }

export default async function Reportar() {
  const usuario = await usuarioActual()
  if (!usuario) redirect('/entrar?volver=%2Freportar')
  return (
    <div className="pagina">
      <div className="aviso-emergencia" role="note">
        <h2>¿Hay peligro ahora? Llama primero.</h2>
        <ul>
          {[
            ['131', 'SAMU'],
            ['132', 'Bomberos'],
            ['133', 'Carabineros'],
            ['130', 'CONAF'],
          ].map(([n, nombre]) => (
            <li key={n}>
              <a href={`tel:${n}`}>
                <Icono d={TRAZOS.telefono} tam={18} />
                <b>{n}</b> {nombre}
              </a>
            </li>
          ))}
        </ul>
        <p>Este portal no reemplaza a los servicios de emergencia.</p>
      </div>
      <h1>Publicar</h1>
      {usuario.bloqueado ? (
        <p className="msg msg-error">
          Tu cuenta está bloqueada: no puedes publicar. <Link href="/acerca">Lee las reglas</Link>.
        </p>
      ) : (
        <FormularioReporte />
      )}
    </div>
  )
}
