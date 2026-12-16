import type { Metadata, Viewport } from 'next'
import { Figtree, Gabarito } from 'next/font/google'
import { Cabecera } from '@/components/Cabecera'
import { entorno } from '@/lib/env'
import { Navegacion } from '@/components/Navegacion'
import { Siluetas } from '@/components/Silueta'
import { usuarioActual } from '@/lib/sesion'
import './globals.css'

const figtree = Figtree({ subsets: ['latin'], weight: ['400', '500', '600'], variable: '--font-figtree', display: 'swap' })
const gabarito = Gabarito({ subsets: ['latin'], weight: ['600', '700'], variable: '--font-gabarito', display: 'swap' })

// Todo depende de la sesión y de la base: nada se prerenderiza.
export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const descripcion = 'Publicaciones de vecinos de la comuna de Nogales: qué está pasando y dónde. Versión de demostración.'
  return {
    metadataBase: new URL(entorno('BETTER_AUTH_URL')),
    title: { default: 'Nogales Seguro', template: '%s · Nogales Seguro' },
    description: descripcion,
    openGraph: { siteName: 'Nogales Seguro', locale: 'es_CL', type: 'website', title: 'Nogales Seguro', description: descripcion },
  }
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#1E5B3A' },
    { media: '(prefers-color-scheme: dark)', color: '#12321F' },
  ],
}

export default async function Layout({ children }: { children: React.ReactNode }) {
  const usuario = await usuarioActual()
  return (
    <html lang="es-CL" className={`${figtree.variable} ${gabarito.variable}`}>
      <body>
        <a href="#contenido" className="saltar">
          Saltar al contenido
        </a>
        <Siluetas />
        <Cabecera sesion={!!usuario} />
        <main id="contenido">{children}</main>
        <Navegacion sesion={!!usuario} className="nav nav-inferior" />
      </body>
    </html>
  )
}
