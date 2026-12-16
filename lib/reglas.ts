import { CATEGORIAS, esCategoria, type CategoriaId } from './categorias.ts'
import { LIMITE } from './limite.ts'
import { buscarDatosPersonales } from './pii.ts'

// Rectángulo que contiene la comuna: sirve para los límites del mapa y como CHECK grueso en la base. El límite real es LIMITE.
export const COMUNA = { latMin: -32.81, latMax: -32.591, lngMin: -71.319, lngMax: -71.034 }
export const CENTRO: [number, number] = [-32.736, -71.2]

export const LIMITE_EVENTOS_HORA = 5
export const LIMITE_ACTUALIZACIONES_HORA = 20

export const redondear = (n: number) => Math.round(n * 1000) / 1000
// Punto en polígono (rayo hacia el este) contra el límite real de la comuna.
export function dentroDeComuna(lat: number, lng: number) {
  let dentro = false
  for (let i = 0, j = LIMITE.length - 1; i < LIMITE.length; j = i++) {
    const [la, lo] = LIMITE[i]
    const [lb, lp] = LIMITE[j]
    if (la > lat !== lb > lat && lng < ((lp - lo) * (lat - la)) / (lb - la) + lo) dentro = !dentro
  }
  return dentro
}

export type Estado = 'resuelto' | 'expirado' | 'confirmado' | 'sin_confirmar'
export const ETIQUETA_ESTADO: Record<Estado, string> = {
  resuelto: 'Resuelto',
  expirado: 'Vencido',
  confirmado: 'Confirmado',
  sin_confirmar: 'Sin confirmar',
}

export type DatosEstado = { resueltoEn: string | null; expiraEn: string; confirmaciones: number; desmentidos: number }

export function estadoEvento(e: DatosEstado, ahora: number): Estado {
  if (e.resueltoEn) return 'resuelto'
  if (ahora > new Date(e.expiraEn).getTime()) return 'expirado'
  if (e.confirmaciones >= 2 && e.confirmaciones > e.desmentidos) return 'confirmado'
  return 'sin_confirmar'
}

export const esVigente = (e: DatosEstado, ahora: number) => !e.resueltoEn && ahora <= new Date(e.expiraEn).getTime()

export function haceCuanto(desde: string, ahora: number): string {
  const min = Math.max(0, Math.floor((ahora - new Date(desde).getTime()) / 60000))
  if (min < 1) return 'ahora'
  if (min < 60) return `hace ${min} min`
  const h = Math.floor(min / 60)
  if (h < 24) return `hace ${h} h`
  const d = Math.floor(h / 24)
  return d === 1 ? 'hace 1 día' : `hace ${d} días`
}

// Solo rutas internas: evita que ?volver= mande a otro sitio.
export function rutaInterna(v: unknown, porDefecto = '/'): string {
  if (typeof v !== 'string' || !/^\/(?![/\\])[^\\\u0000-\u001f]*$/.test(v)) return porDefecto
  return v
}

export const esUuid = (v: unknown): v is string =>
  typeof v === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v)

const largo = (s: string) => [...s].length

type Validado<T> = { ok: true; valor: T } | { ok: false; error: string }
const mal = (error: string) => ({ ok: false, error }) as const

function textoLibre(valor: string, nombre: string, min: number, max: number): string | null {
  const n = largo(valor)
  if (n < min) return `${nombre} es muy corto: escribe al menos ${min} letras.`
  if (n > max) return `${nombre} es muy largo: máximo ${max} letras.`
  return buscarDatosPersonales(valor)
}

export function validarApodo(apodo: unknown): string | null {
  const a = typeof apodo === 'string' ? apodo.trim() : ''
  return textoLibre(a, 'El apodo', 2, 30)
}

export function validarEvento(e: { categoria: unknown; texto: unknown; referencia: unknown; lat: unknown; lng: unknown }): Validado<{
  categoria: CategoriaId
  texto: string
  referencia: string | null
  lat: number
  lng: number
}> {
  if (!esCategoria(e.categoria)) return mal('Elige la categoría de la publicación.')
  const lat = Number(e.lat)
  const lng = Number(e.lng)
  if (e.lat === '' || e.lng === '' || !Number.isFinite(lat) || !Number.isFinite(lng)) return mal('Marca el lugar en el mapa.')
  if (!dentroDeComuna(redondear(lat), redondear(lng))) return mal('Ese punto está fuera de la comuna de Nogales.')
  const texto = String(e.texto ?? '').trim()
  const errTexto = textoLibre(texto, 'El texto', 10, 500)
  if (errTexto) return mal(errTexto)
  const referencia = String(e.referencia ?? '').trim()
  if (referencia) {
    const errRef = textoLibre(referencia, 'La referencia', 1, 100)
    if (errRef) return mal(errRef)
  }
  return { ok: true, valor: { categoria: e.categoria, texto, referencia: referencia || null, lat, lng } }
}

export function validarActualizacion(texto: unknown): Validado<string> {
  const t = String(texto ?? '').trim()
  const err = textoLibre(t, 'El comentario', 3, 300)
  return err ? mal(err) : { ok: true, valor: t }
}

// Motivos de moderación y denuncias: los lee solo el admin, no pasan por el filtro de datos personales.
export function validarMotivo(motivo: unknown): Validado<string> {
  const m = String(motivo ?? '').trim()
  const n = largo(m)
  if (n < 3) return mal('Escribe un motivo (al menos 3 letras).')
  if (n > 300) return mal('El motivo es muy largo: máximo 300 letras.')
  return { ok: true, valor: m }
}

export const vigenciaHoras = (id: CategoriaId) => CATEGORIAS.find((c) => c.id === id)!.vigenciaHoras
