'use client'

import { useState } from 'react'
import { authClient } from '@/lib/auth-client'
import { rutaInterna, validarApodo } from '@/lib/reglas'

// Better Auth responde en inglés: se traducen los casos que una persona puede encontrar.
const ERRORES: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: 'El correo o la contraseña no coinciden.',
  INVALID_PASSWORD: 'El correo o la contraseña no coinciden.',
  USER_ALREADY_EXISTS: 'Ya existe una cuenta con ese correo. Prueba entrar.',
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: 'Ya existe una cuenta con ese correo. Prueba entrar.',
  INVALID_EMAIL: 'Revisa el correo: no parece válido.',
  PASSWORD_TOO_SHORT: 'La contraseña es muy corta: mínimo 10 caracteres.',
  TOO_MANY_REQUESTS: 'Demasiados intentos. Espera un momento y prueba de nuevo.',
}

export function FormularioEntrar({ volver }: { volver: string }) {
  const [crear, setCrear] = useState(false)
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')
    const f = new FormData(e.currentTarget)
    const email = String(f.get('email') ?? '').trim()
    const password = String(f.get('password') ?? '')
    const name = String(f.get('name') ?? '').trim()
    if (crear) {
      const mal = validarApodo(name)
      if (mal) return setError(mal)
      if (password.length < 10) return setError(ERRORES.PASSWORD_TOO_SHORT)
    }
    setEnviando(true)
    const { error: err } = crear ? await authClient.signUp.email({ email, password, name }) : await authClient.signIn.email({ email, password })
    if (err) {
      setError((err.code && ERRORES[err.code]) || err.message || 'No pudimos completar la acción. Intenta de nuevo.')
      setEnviando(false)
      return
    }
    window.location.assign(rutaInterna(volver)) // recarga completa para que el servidor vea la sesión nueva
  }

  return (
    <form onSubmit={enviar}>
      <div className="pestanas" role="group" aria-label="Tipo de acceso">
        <button type="button" aria-pressed={!crear} onClick={() => setCrear(false)}>
          Ya tengo cuenta
        </button>
        <button type="button" aria-pressed={crear} onClick={() => setCrear(true)}>
          Crear cuenta
        </button>
      </div>
      {crear && (
        <label className="campo">
          <span>Apodo (lo verán todos)</span>
          <input name="name" minLength={2} maxLength={30} required autoComplete="nickname" />
          <small>Entre 2 y 30 letras. No uses tu nombre completo, RUT ni teléfono.</small>
        </label>
      )}
      <label className="campo">
        <span>Correo</span>
        <input name="email" type="email" required autoComplete="email" />
        {crear && <small>Solo lo ve el admin. Nunca se publica.</small>}
      </label>
      <label className="campo">
        <span>Contraseña</span>
        <input name="password" type="password" required minLength={crear ? 10 : undefined} autoComplete={crear ? 'new-password' : 'current-password'} />
        {crear && <small>Mínimo 10 caracteres.</small>}
      </label>
      <p className="msg msg-error" role="alert">
        {error}
      </p>
      <button className="btn btn-grande" disabled={enviando}>
        {enviando ? 'Un momento…' : crear ? 'Crear cuenta' : 'Entrar'}
      </button>
    </form>
  )
}
