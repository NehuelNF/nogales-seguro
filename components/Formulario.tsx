'use client'

import { createContext, startTransition, useActionState, useContext, useEffect, useRef, type ReactNode } from 'react'
import type { Resultado } from '@/app/acciones'

// `useFormStatus` no sirve sin `action`: el estado de envío se comparte por contexto.
export const Enviando = createContext(false)

// Se envía con onSubmit y no con action={...}: React 19 reinicia el formulario al terminar una action
// y se perdería lo escrito cuando el servidor rechaza el envío. El submitter va en el FormData (name/value de los botones).
export function enviar(e: React.FormEvent<HTMLFormElement>, ejecutar: (datos: FormData) => void) {
  e.preventDefault()
  const datos = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter)
  startTransition(() => ejecutar(datos))
}

// Formulario de Server Action: los errores se anuncian con aria-live y las regiones siempre existen en el DOM.
export function Formulario({
  accion,
  className,
  children,
}: {
  accion: (previo: Resultado, datos: FormData) => Promise<Resultado>
  className?: string
  children: ReactNode
}) {
  const [res, ejecutar, pendiente] = useActionState(accion, null)
  const ref = useRef<HTMLFormElement>(null)
  useEffect(() => {
    if (res?.ok) ref.current?.reset() // solo se limpia si salió bien
  }, [res])
  return (
    <form ref={ref} onSubmit={(e) => enviar(e, ejecutar)} className={className}>
      <Enviando.Provider value={pendiente}>{children}</Enviando.Provider>
      <p className="msg msg-error" role="alert">
        {res?.error}
      </p>
      <p className="msg msg-ok" role="status">
        {res?.ok}
      </p>
    </form>
  )
}

export function Boton({ children, className = 'btn', ...resto }: React.ComponentProps<'button'>) {
  const pendiente = useContext(Enviando)
  return (
    <button type="submit" className={className} disabled={pendiente} {...resto}>
      {pendiente ? 'Enviando…' : children}
    </button>
  )
}
