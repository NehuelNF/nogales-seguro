import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buscarDatosPersonales as bad } from '../lib/pii.ts'

const debeRechazar = [
  'El conductor, RUT 12.345.678-5, huyó',
  'rut 12345678-K',
  '9.876.543-2',
  'patente BCDF-12',
  'patente bcdf12',
  'BC DF 12 se fue hacia el norte',
  'auto AB-1234 color rojo',
  'auto ab1234 color rojo',
  'AB 1234',
  'AB.12.34',
  'llamen al +56 9 8765 4321',
  'llamar al 987654321',
  '9-8765-4321',
  '(32) 2345678',
  '56987654321',
  'escribe a juan.perez@correo.cl',
  'juan@correo.cl',
]
const debeAceptar = [
  'Accidente en Ruta 5 a la altura del km 102',
  'Pasó a las 20:30 aprox.',
  'Chocaron 2 autos',
  'Camino F-30 cortado',
  'Ruta F-30-E sin paso',
  'Corte de 1500 clientes en el sector',
  'Más de 2000 personas sin agua',
  'Hoy 16-12-2026 se corta la luz',
  'Llamen al 131 o al 133',
  'Humo visible desde la ruta 60 CH',
  'Se juntan a las 18:00 en la plaza',
  'Calle 3 con 5',
  'EN 2030 SE ARREGLA', // mayúsculas con palabra común, no es patente
  'Perro café, collar rojo, 12 kilos',
  'km 98,5 de la ruta 5 sur',
]

test('rechaza datos personales', () => {
  for (const t of debeRechazar) assert.notEqual(bad(t), null, `debía rechazar: ${t}`)
})

test('acepta textos normales', () => {
  for (const t of debeAceptar) assert.equal(bad(t), null, `no debía rechazar: ${t}`)
})

test('el mensaje explica qué quitar', () => {
  assert.match(bad('rut 12345678-K')!, /RUT/)
  assert.match(bad('BCDF-12')!, /patente/)
  assert.match(bad('a@b.cl')!, /correo/)
  assert.match(bad('987654321')!, /teléfono/)
})
