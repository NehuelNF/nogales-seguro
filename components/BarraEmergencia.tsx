import { Icono, TRAZOS } from './Icono'

// Sin uso por ahora: se quitó del layout a pedido, pero se conserva para volver a usarla en otro apartado.
const NUMEROS = [
  ['131', 'SAMU'],
  ['132', 'Bomberos'],
  ['133', 'Carabineros'],
  ['130', 'CONAF'],
] as const

export function BarraEmergencia() {
  return (
    <nav className="emergencia" aria-label="Números de emergencia">
      <ul>
        {NUMEROS.map(([n, nombre]) => (
          <li key={n}>
            <a href={`tel:${n}`} aria-label={`Llamar al ${n}, ${nombre}`}>
              <Icono d={TRAZOS.telefono} tam={16} />
              <span>
                <b>{n}</b> {nombre}
              </span>
            </a>
          </li>
        ))}
      </ul>
      <p>
        <span className="largo">Portal informativo. No reemplaza a los servicios de emergencia ni a una denuncia formal.</span>
        <span className="corto">Portal informativo: no reemplaza a emergencias.</span>
      </p>
    </nav>
  )
}
