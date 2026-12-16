import { test } from 'node:test'
import assert from 'node:assert/strict'
import { CATEGORIAS } from '../lib/categorias.ts'
import {
  estadoEvento,
  haceCuanto,
  rutaInterna,
  validarEvento,
  validarActualizacion,
  validarApodo,
  validarMotivo,
  esUuid,
  dentroDeComuna,
  redondear,
  esVigente,
} from '../lib/reglas.ts'

const ahora = Date.parse('2026-12-16T12:00:00Z')
const en = (h: number) => new Date(ahora + h * 3600_000).toISOString()
const base = { resueltoEn: null, expiraEn: en(2), confirmaciones: 0, desmentidos: 0 }

test('vigencia por categoría', () => {
  const h = Object.fromEntries(CATEGORIAS.map((c) => [c.id, c.vigenciaHoras]))
  assert.deepEqual(h, { incendio: 12, asalto: 6, accidente: 4, corte: 12, ruta: 12, mascota: 168, otro: 6 })
})

test('estado calculado y su prioridad', () => {
  assert.equal(estadoEvento(base, ahora), 'sin_confirmar')
  assert.equal(estadoEvento({ ...base, confirmaciones: 1 }, ahora), 'sin_confirmar')
  assert.equal(estadoEvento({ ...base, confirmaciones: 2 }, ahora), 'confirmado')
  assert.equal(estadoEvento({ ...base, confirmaciones: 2, desmentidos: 2 }, ahora), 'sin_confirmar')
  assert.equal(estadoEvento({ ...base, confirmaciones: 3, desmentidos: 2 }, ahora), 'confirmado')
  assert.equal(estadoEvento({ ...base, confirmaciones: 3, expiraEn: en(-1) }, ahora), 'expirado')
  assert.equal(estadoEvento({ ...base, confirmaciones: 3, expiraEn: en(-1), resueltoEn: en(-2) }, ahora), 'resuelto')
  assert.equal(esVigente(base, ahora), true)
  assert.equal(esVigente({ ...base, resueltoEn: en(-1) }, ahora), false)
  assert.equal(esVigente({ ...base, expiraEn: en(-1) }, ahora), false)
})

test('hace cuánto', () => {
  assert.equal(haceCuanto(en(0), ahora), 'ahora')
  assert.equal(haceCuanto(new Date(ahora - 5 * 60000).toISOString(), ahora), 'hace 5 min')
  assert.equal(haceCuanto(en(-3), ahora), 'hace 3 h')
  assert.equal(haceCuanto(en(-24), ahora), 'hace 1 día')
  assert.equal(haceCuanto(en(-72), ahora), 'hace 3 días')
})

test('?volver= solo acepta rutas internas', () => {
  assert.equal(rutaInterna('/reportar'), '/reportar')
  assert.equal(rutaInterna('/evento/abc?x=1'), '/evento/abc?x=1')
  for (const malo of ['https://malo.cl', '//malo.cl', '/\\malo.cl', 'malo.cl', '', undefined, null, '/a\nb', 'javascript:alert(1)'])
    assert.equal(rutaInterna(malo), '/', String(malo))
})

test('comuna y redondeo', () => {
  assert.equal(dentroDeComuna(-32.736, -71.2), true)
  assert.equal(dentroDeComuna(-33, -71.2), false)
  assert.equal(dentroDeComuna(-32.736, -70.9), false)
  assert.equal(redondear(-32.73649), -32.736)
  assert.equal(redondear(-71.2005), -71.2) // 3 decimales ~ 100 m
})

const ev = { categoria: 'incendio', texto: 'Humo en el cerro, se ve desde varios lados', referencia: '', lat: '-32.7361', lng: '-71.2002' }

test('validarEvento', () => {
  const r = validarEvento(ev)
  assert.ok(r.ok)
  if (r.ok) assert.equal(r.valor.referencia, null)
  assert.equal(validarEvento({ ...ev, categoria: 'x' }).ok, false)
  assert.equal(validarEvento({ ...ev, texto: 'corto' }).ok, false)
  assert.equal(validarEvento({ ...ev, texto: 'a'.repeat(501) }).ok, false)
  assert.equal(validarEvento({ ...ev, texto: 'a'.repeat(500) }).ok, true)
  assert.equal(validarEvento({ ...ev, referencia: 'a'.repeat(101) }).ok, false)
  assert.equal(validarEvento({ ...ev, lat: '' }).ok, false)
  assert.equal(validarEvento({ ...ev, lat: 'abc' }).ok, false)
  assert.equal(validarEvento({ ...ev, lat: '-33.5' }).ok, false)
  assert.equal(validarEvento({ ...ev, texto: 'Llamen al 987654321 por favor' }).ok, false)
  assert.equal(validarEvento({ ...ev, referencia: 'cerca de AB-1234' }).ok, false)
  assert.equal(validarEvento({ ...ev, lat: '-32.787', lng: '-71.197' }).ok, false) // La Calera: fuera del límite real
})

test('actualizaciones, apodo y motivo', () => {
  assert.equal(validarActualizacion('ok').ok, false)
  assert.equal(validarActualizacion('Ya llegó Bomberos').ok, true)
  assert.equal(validarActualizacion('a'.repeat(301)).ok, false)
  assert.equal(validarActualizacion('llamen 912345678').ok, false)
  assert.equal(validarApodo('A'), 'El apodo es muy corto: escribe al menos 2 letras.')
  assert.equal(validarApodo('Vecina del cerro'), null)
  assert.notEqual(validarApodo('a'.repeat(31)), null)
  assert.notEqual(validarApodo('juan@correo.cl'), null)
  assert.equal(validarMotivo('  ').ok, false)
  assert.equal(validarMotivo('Datos de una persona').ok, true)
})

test('uuid', () => {
  assert.equal(esUuid('3f2b8c1e-5d4a-4b7e-9a1c-0e2d3f4a5b6c'), true)
  assert.equal(esUuid("1'; drop table eventos;--"), false)
})

test('límite real de la comuna (no el rectángulo)', async () => {
  assert.equal(dentroDeComuna(-32.731, -71.203), true) // Nogales
  assert.equal(dentroDeComuna(-32.684, -71.221), true) // El Melón
  assert.equal(dentroDeComuna(-32.787, -71.197), false) // La Calera: dentro del rectángulo, fuera de la comuna
  const { COMUNA } = await import('../lib/reglas.ts')
  const { LIMITE } = await import('../lib/limite.ts')
  // el CHECK de la base es el rectángulo: el polígono no puede salirse de él
  for (const [la, lo] of LIMITE) assert.ok(la >= COMUNA.latMin && la <= COMUNA.latMax && lo >= COMUNA.lngMin && lo <= COMUNA.lngMax, `${la},${lo}`)
  const { EVENTOS } = await import('../scripts/seed.mjs')
  for (const e of EVENTOS) assert.equal(dentroDeComuna(e.lat, e.lng), true, `${e.ref} ${e.lat},${e.lng}`)
})
