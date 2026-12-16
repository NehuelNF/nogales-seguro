'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Icono, TRAZOS } from './Icono'

// Los mismos destinos en la barra inferior (celular) y en la cabecera (escritorio); el CSS muestra una u otra.
export function Navegacion({ sesion, className }: { sesion: boolean; className: string }) {
  const ruta = usePathname()
  const destinos = [
    { href: '/', texto: 'Inicio', icono: TRAZOS.casa, activo: ruta === '/' },
    { href: '/mapa', texto: 'Mapa', icono: TRAZOS.mapa, activo: ruta === '/mapa' },
    { href: '/reportar', texto: 'Publicar', icono: TRAZOS.mas, activo: ruta === '/reportar', clase: 'nav-publicar' },
    sesion
      ? { href: '/cuenta', texto: 'Cuenta', icono: TRAZOS.persona, activo: ruta === '/cuenta' }
      : { href: '/entrar', texto: 'Entrar', icono: TRAZOS.persona, activo: ruta === '/entrar' },
  ]
  return (
    <nav className={className} aria-label="Principal">
      <ul>
        {destinos.map((d) => (
          <li key={d.href}>
            <Link href={d.href} className={d.clase} aria-current={d.activo ? 'page' : undefined}>
              <span className="nav-ico">
                <Icono d={d.icono} tam={24} />
              </span>
              <span>{d.texto}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
