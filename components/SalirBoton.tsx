'use client'

import { authClient } from '@/lib/auth-client'

export function SalirBoton() {
  return (
    <button
      type="button"
      className="btn btn-sec"
      onClick={async () => {
        await authClient.signOut()
        window.location.assign('/')
      }}
    >
      Salir
    </button>
  )
}
