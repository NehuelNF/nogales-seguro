import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Icono, TRAZOS } from '@/components/Icono'
import { SalirBoton } from '@/components/SalirBoton'
import { Avatar } from '@/components/Publicacion'
import { esAdmin, usuarioActual } from '@/lib/sesion'

export const metadata: Metadata = { title: 'Cuenta' }

export default async function Cuenta() {
  const usuario = await usuarioActual()
  if (!usuario) redirect('/entrar?volver=%2Fcuenta')
  return (
    <div className="pagina pagina-angosta">
      <h1>Tu cuenta</h1>
      <div className="saludo">
        <Avatar apodo={usuario.apodo} grande />
        <p>
          Tu apodo público
          <b>{usuario.apodo}</b>
        </p>
      </div>
      <ul className="menu-cuenta">
        <li>
          <Link href="/acerca">
            Acerca de Nogales Seguro y reglas <Icono d={TRAZOS.flecha} tam={20} />
          </Link>
        </li>
        {esAdmin(usuario) && (
          <li>
            <Link href="/admin">
              Panel de admin <Icono d={TRAZOS.flecha} tam={20} />
            </Link>
          </li>
        )}
      </ul>
      <SalirBoton />
    </div>
  )
}
