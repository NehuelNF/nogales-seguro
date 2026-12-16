import Link from 'next/link'
import { Silueta } from '@/components/Silueta'

export default function NoEncontrado() {
  return (
    <div className="pagina pagina-angosta centrado">
      <Silueta className="vacio-silueta" />
      <h1>No encontramos esta página</h1>
      <p>Puede que la publicación ya no esté disponible o que el enlace esté mal escrito.</p>
      <Link href="/" className="btn">
        Volver al inicio
      </Link>
    </div>
  )
}
