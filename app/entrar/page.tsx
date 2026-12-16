import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { FormularioEntrar } from '@/components/FormularioEntrar'
import { Logo } from '@/components/Silueta'
import { rutaInterna } from '@/lib/reglas'
import { usuarioActual } from '@/lib/sesion'

export const metadata: Metadata = { title: 'Entrar' }

export default async function Entrar({ searchParams }: { searchParams: Promise<{ volver?: string | string[] }> }) {
  const { volver } = await searchParams
  const destino = rutaInterna(Array.isArray(volver) ? volver[0] : volver)
  if (await usuarioActual()) redirect(destino)
  return (
    <div className="pagina pagina-angosta">
      <p className="marca-centro">
        <Logo className="logo logo-grande" />
        <span>Nogales Seguro</span>
      </p>
      <div className="tarjeta">
      <h1>Entrar o crear cuenta</h1>
      <p>Para leer el muro y ver el mapa no necesitas cuenta. Para publicar, comentar, votar o denunciar, sí.</p>
      <FormularioEntrar volver={destino} />
      </div>
      <p className="ayuda">Versión de demostración: no verificamos tu correo. Guardamos tu correo, tu apodo, tus publicaciones, comentarios y votos. Mira los detalles en &quot;Acerca&quot;.</p>
    </div>
  )
}
