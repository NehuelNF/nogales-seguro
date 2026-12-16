// Filtro de datos personales para todo texto libre. Devuelve un mensaje que explica
// qué quitar, o null si el texto está bien.
// shortcut: reglas por patrón, no entiende nombres ni direcciones; mejorar con moderación y denuncias (ya existen) o una lista de palabras si aparece abuso.

const CONSONANTES = 'BCDFGHJKLPRSTVWXYZ' // las que usa el formato nuevo de patentes (sin vocales, M, N, Ñ ni Q)
const SEP = '[\\s.\\-]?'

const CORREO = /[^\s@]+@[^\s@]+\.[^\s@]+/
const RUT = /\b\d{1,2}\.\d{3}\.\d{3}\s?-\s?[\dkK]\b|\b\d{7,8}\s?-\s?[\dkK]\b/
const PATENTE_NUEVA = new RegExp(`\\b[${CONSONANTES}]{2}${SEP}[${CONSONANTES}]{2}${SEP}\\d{2}\\b`, 'i')
// AA-1234, AA.1234, AA1234, AA.12.34. Con solo un espacio ("AA 1234") se exige mayúscula
// y se descartan palabras comunes, para no chocar con "corte de 1500 clientes".
const PATENTE_ANTIGUA = /\b[A-Z]{2}(?:[-.]?\d{2}[-.]?\d{2})\b/i
const PATENTE_ANTIGUA_ESPACIO = /\b([A-Z]{2})\s\d{4}\b/g
const PALABRAS = new Set(['DE', 'EN', 'EL', 'LA', 'LO', 'AL', 'SE', 'UN', 'ES', 'NO', 'SI', 'YA', 'NI', 'HA', 'HE', 'ME', 'MI', 'SU', 'TU', 'TE', 'LE', 'YO', 'VA'])
// 8 o más dígitos, con separadores simples: cubre +56 9 1234 5678, 9-1234-5678, (32) 2123456
const TELEFONO = /(?<![$\d])\+?\d(?:[\s().-]{0,2}\d){7,}/

// Las fechas (16-12-2026) tienen 8 dígitos y no son teléfonos.
const FECHA = /\b\d{1,2}[-./]\d{1,2}[-./]\d{2,4}\b/g

export function buscarDatosPersonales(texto: string): string | null {
  if (CORREO.test(texto)) return 'Parece que escribiste un correo electrónico. Quítalo: aquí no se publican datos de personas.'
  if (RUT.test(texto)) return 'Parece que escribiste un RUT. Quítalo: aquí no se publican datos de personas.'
  const antiguaConEspacio = [...texto.matchAll(PATENTE_ANTIGUA_ESPACIO)].some((m) => m[1] === m[1].toUpperCase() && !PALABRAS.has(m[1]))
  if (PATENTE_NUEVA.test(texto) || PATENTE_ANTIGUA.test(texto) || antiguaConEspacio)
    return 'Parece que escribiste una patente. Quítala y describe el vehículo solo por tipo y color.'
  if (TELEFONO.test(texto.replace(FECHA, ' '))) return 'Parece que escribiste un teléfono u otro número largo. Quítalo: aquí no se publican datos de personas.'
  return null
}
