import { useEffect, useState } from 'react'

// Llama a `cargar` cada 30 s solo con la pestaña visible, y apenas se vuelve a ella.
// Devuelve la hora actual (parte de la del servidor para no desajustar la hidratación).
export function useSondeo(cargar: () => void, ahoraInicial: number) {
  const [ahora, setAhora] = useState(ahoraInicial)
  useEffect(() => {
    let t: ReturnType<typeof setInterval> | undefined
    const parar = () => clearInterval(t)
    const iniciar = () => {
      parar()
      t = setInterval(() => {
        cargar()
        setAhora(Date.now())
      }, 30_000)
    }
    const alCambiar = () => {
      if (document.visibilityState === 'visible') {
        cargar()
        setAhora(Date.now())
        iniciar()
      } else parar()
    }
    setAhora(Date.now())
    if (document.visibilityState === 'visible') iniciar()
    document.addEventListener('visibilitychange', alCambiar)
    return () => {
      parar()
      document.removeEventListener('visibilitychange', alCambiar)
    }
  }, [cargar])
  return ahora
}
