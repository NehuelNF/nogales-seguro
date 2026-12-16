import { db } from './db.ts'

// Lo único que el navegador recibe de un evento: nunca el correo ni el id del autor, solo el apodo.
export type EventoPublico = {
  id: string
  categoria: string
  texto: string
  referencia: string | null
  lat: number
  lng: number
  creadoEn: string
  expiraEn: string
  resueltoEn: string | null
  esEjemplo: boolean
  apodo: string
  confirmaciones: number
  desmentidos: number
  comentarios: number
  // Según la sesión de quien consulta. Nunca el id del autor ni de otros votantes.
  miVoto: 'confirma' | 'desmiente' | null
  esMia: boolean
}

// $n es el parámetro con el id de quien consulta (puede ser null).
const columnas = (n: number) => `
  e.id, e.categoria, e.texto, e.referencia, e.lat::float8 as lat, e.lng::float8 as lng,
  e.creado_en, e.expira_en, e.resuelto_en, e.es_ejemplo, u.name as apodo,
  (select count(*)::int from votos v where v.evento_id = e.id and v.tipo = 'confirma') as confirmaciones,
  (select count(*)::int from votos v where v.evento_id = e.id and v.tipo = 'desmiente') as desmentidos,
  (select count(*)::int from actualizaciones a where a.evento_id = e.id and a.oculto_en is null) as comentarios,
  (select tipo from votos v where v.evento_id = e.id and v.usuario = $${n}) as mi_voto,
  coalesce(e.autor = $${n}, false) as es_mia`

function aPublico(r: Record<string, any>): EventoPublico {
  return {
    id: r.id,
    categoria: r.categoria,
    texto: r.texto,
    referencia: r.referencia,
    lat: r.lat,
    lng: r.lng,
    creadoEn: r.creado_en.toISOString(),
    expiraEn: r.expira_en.toISOString(),
    resueltoEn: r.resuelto_en?.toISOString() ?? null,
    esEjemplo: r.es_ejemplo,
    apodo: r.apodo,
    confirmaciones: r.confirmaciones,
    desmentidos: r.desmentidos,
    comentarios: r.comentarios,
    miVoto: r.mi_voto,
    esMia: r.es_mia,
  }
}

// Vigentes; con `cerrados`, también los resueltos o vencidos en los últimos 7 días.
// `recientes`: lo más nuevo primero (muro); si no, los vigentes primero (mapa).
// shortcut: tope de 200 filas y sin paginación; paginar por fecha si el muro crece.
export async function listarEventos(cerrados: boolean, usuarioId: string | null, recientes = false): Promise<EventoPublico[]> {
  const filtro = cerrados
    ? `least(coalesce(e.resuelto_en, e.expira_en), e.expira_en) > now() - interval '7 days'`
    : `e.resuelto_en is null and e.expira_en > now()`
  const { rows } = await db().query(
    `select ${columnas(1)} from eventos e join "user" u on u.id = e.autor
     where e.oculto_en is null and ${filtro}
     order by ${recientes ? '' : '(e.resuelto_en is not null or e.expira_en <= now()), '}e.creado_en desc limit 200`,
    [usuarioId],
  )
  return rows.map(aPublico)
}

// Un evento oculto devuelve null (la ficha responde 404).
export async function obtenerEvento(id: string, usuarioId: string | null): Promise<EventoPublico | null> {
  const { rows } = await db().query(
    `select ${columnas(2)}
     from eventos e join "user" u on u.id = e.autor where e.id = $1 and e.oculto_en is null`,
    [id, usuarioId],
  )
  return rows[0] ? aPublico(rows[0]) : null
}

export type ActualizacionPublica = { id: string; texto: string; creadoEn: string; apodo: string }

export async function listarActualizaciones(eventoId: string): Promise<ActualizacionPublica[]> {
  const { rows } = await db().query(
    `select a.id, a.texto, a.creado_en, u.name as apodo from actualizaciones a join "user" u on u.id = a.autor
     where a.evento_id = $1 and a.oculto_en is null order by a.creado_en`,
    [eventoId],
  )
  return rows.map((r) => ({ id: r.id, texto: r.texto, creadoEn: r.creado_en.toISOString(), apodo: r.apodo }))
}
