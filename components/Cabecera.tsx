import Link from 'next/link'
import { Navegacion } from './Navegacion'
import { Logo } from './Silueta'

export function Cabecera({ sesion }: { sesion: boolean }) {
  return (
    <header className="cabecera">
      <Link href="/" className="marca">
        <Logo className="logo" />
        <span>Nogales Seguro</span>
      </Link>
      <Navegacion sesion={sesion} className="nav nav-escritorio" />
    </header>
  )
}
