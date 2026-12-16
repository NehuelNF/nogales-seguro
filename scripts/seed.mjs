import { pathToFileURL } from 'node:url'
import pg from 'pg'
import { cargarEntorno } from './entorno.mjs'
import { CATEGORIAS } from '../lib/categorias.ts'

const horas = Object.fromEntries(CATEGORIAS.map((c) => [c.id, c.vigenciaHoras]))
// Usuarios sin credenciales (no tienen fila en "account"): nadie puede entrar con ellos.
const VECINOS = [
  ['ejemplo-1', 'Melonero'],
  ['ejemplo-2', 'Nogalina'],
  ['ejemplo-3', 'Parronal'],
  ['ejemplo-4', 'Caminante'],
]

// Zonas genéricas repartidas dentro de la comuna, cerca del centro: no son lugares reales.
// a = índice del autor en VECINOS; min = hace cuántos minutos se creó; c/d = confirmaciones y desmentidos
// (votan las otras tres cuentas: un autor no vota lo suyo); resuelto = hace cuántos minutos se resolvió;
// coms = [autor, texto, hace cuántos minutos].
export const EVENTOS = [
  { cat: 'incendio', a: 0, min: 25, lat: -32.706, lng: -71.236, ref: 'Cerros entre Nogales y El Melón', c: 3, d: 0,
    texto: 'Se ve humo en un cerro, parece pastizal. Se alcanza a ver desde varios sectores.',
    coms: [[1, 'Yo también lo veo desde mi casa, se ve harto humo.', 15], [2, 'Se ve menos humo. Parece que ya llegó ayuda.', 8], [0, 'Sigo mirando: el humo va hacia el otro cerro.', 4]] },
  { cat: 'accidente', a: 3, min: 40, lat: -32.690, lng: -71.217, ref: 'Camino principal, zona de El Melón', c: 1, d: 0,
    texto: 'Choque entre dos autos, hay tránsito lento. No se sabe si hay lesionados.',
    coms: [[1, 'Pasé hace poco y el tránsito va muy lento.', 20]] },
  { cat: 'corte', a: 1, min: 180, lat: -32.735, lng: -71.213, ref: 'Sector poniente de Nogales', c: 3, d: 0,
    texto: 'Sin luz en varias casas del sector. Dicen que la empresa ya fue avisada.',
    coms: [[2, 'Aquí en mi cuadra tampoco hay luz.', 120], [3, 'Ya volvió la luz en algunas casas, en otras no.', 60]] },
  { cat: 'ruta', a: 2, min: 120, lat: -32.708, lng: -71.214, ref: 'Camino entre dos poblados', c: 1, d: 2,
    texto: 'Dicen que hay un árbol caído en el camino, pero otros comentan que ya se despejó.',
    coms: [[3, 'Pasé hace un rato y se podía avanzar por un solo lado.', 60]] },
  { cat: 'mascota', a: 1, min: 1500, lat: -32.728, lng: -71.201, ref: 'Zona céntrica de Nogales', c: 0, d: 0,
    texto: 'Se perdió un perro mediano, color café, con collar rojo. Es muy amistoso.',
    coms: [[2, 'Vi un perro parecido cerca de la plaza, pero no tenía collar rojo.', 600], [1, 'Gracias, voy a pasar a mirar.', 590]] },
  { cat: 'asalto', a: 2, min: 540, lat: -32.734, lng: -71.201, ref: 'Zona comercial', c: 1, d: 1,
    texto: 'Vecinos comentan un robo en un local durante la noche. No hay más detalles.',
    coms: [[0, 'Conviene revisar que los locales queden bien cerrados.', 400]] },
  { cat: 'ruta', a: 0, min: 180, resuelto: 60, lat: -32.655, lng: -71.215, ref: 'Camino rural al norte', c: 2, d: 0,
    texto: 'Camino cortado por un árbol caído. Ya lo retiraron y se puede pasar.',
    coms: [[3, 'Ya está despejado, confirmo.', 90]] },
  { cat: 'otro', a: 3, min: 60, lat: -32.732, lng: -71.204, ref: 'Zona céntrica de Nogales', c: 0, d: 0,
    texto: 'Vecinos se juntan esta tarde para limpiar un canal. Se necesitan manos.',
    coms: [[1, '¿A qué hora parten?', 30], [3, 'A las 18:00 en la plaza.', 25]] },
]

export async function sembrar(pool) {
  const cli = await pool.connect()
  try {
    await cli.query('begin')
    await cli.query('delete from eventos where es_ejemplo') // votos, comentarios y denuncias caen en cascada
    for (const [id, nombre] of VECINOS)
      await cli.query(
        `insert into "user" (id, name, email, "emailVerified", "createdAt", "updatedAt")
         values ($1, $2, $3, false, now(), now()) on conflict (id) do update set name = excluded.name`,
        [id, nombre, `${id}@ejemplo.invalid`],
      )
    for (const e of EVENTOS) {
      const { rows } = await cli.query(
        `insert into eventos (autor, categoria, texto, referencia, lat, lng, creado_en, expira_en, resuelto_en, es_ejemplo)
         values ($1, $2, $3, $4, $5, $6, now() - make_interval(mins => $7), now() - make_interval(mins => $7) + make_interval(hours => $8),
                 case when $9::int is null then null else now() - make_interval(mins => $9::int) end, true)
         returning id`,
        [VECINOS[e.a][0], e.cat, e.texto, e.ref, e.lat, e.lng, e.min, horas[e.cat], e.resuelto ?? null],
      )
      const id = rows[0].id
      const votantes = VECINOS.filter((_, i) => i !== e.a) // 3 votantes: un evento de ejemplo no puede tener más de 3 votos
      for (let i = 0; i < e.c + e.d; i++)
        await cli.query('insert into votos (evento_id, usuario, tipo) values ($1, $2, $3)', [id, votantes[i][0], i < e.c ? 'confirma' : 'desmiente'])
      for (const [quien, texto, hace] of e.coms)
        await cli.query('insert into actualizaciones (evento_id, autor, texto, creado_en) values ($1, $2, $3, now() - make_interval(mins => $4))', [id, VECINOS[quien][0], texto, hace])
    }
    await cli.query('commit')
  } catch (e) {
    await cli.query('rollback')
    throw e
  } finally {
    cli.release()
  }
}

export async function sembrarSiNoHayVigentes(pool) {
  const { rows } = await pool.query('select 1 from eventos where oculto_en is null and resuelto_en is null and expira_en > now() limit 1')
  if (rows.length) return false
  await sembrar(pool)
  return true
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const pool = new pg.Pool({ connectionString: cargarEntorno() })
  try {
    await sembrar(pool)
    console.log(`Eventos de ejemplo recreados: ${EVENTOS.length}.`)
  } catch (e) {
    console.error(e.message)
    process.exitCode = 1
  } finally {
    await pool.end()
  }
}
