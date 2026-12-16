'use server'

import { refresh } from 'next/cache'
import { redirect } from 'next/navigation'
import type { PoolClient } from 'pg'
import { db } from '@/lib/db'
import { esAdmin, usuarioActual, type Usuario } from '@/lib/sesion'
import {
  LIMITE_ACTUALIZACIONES_HORA,
  LIMITE_EVENTOS_HORA,
  esUuid,
  validarActualizacion,
  validarEvento,
  validarMotivo,
  vigenciaHoras,
} from '@/lib/reglas'

export type Conteos = { confirmaciones: number; desmentidos: number; miVoto: 'confirma' | 'desmiente' | null }
export type Resultado = { error?: string; ok?: string; voto?: Conteos } | null
type Auth = { usuario: Usuario } | { error: string }

const campo = (fd: FormData, nombre: string) => {
  const v = fd.get(nombre)
  return typeof v === 'string' ? v : ''
}

// Cada acción es una puerta pública: se vuelve a comprobar sesión y bloqueo en la base, aunque la pantalla ya lo haya hecho.
async function escritor(): Promise<Auth> {
  const usuario = await usuarioActual()
  if (!usuario) return { error: 'Entra a tu cuenta para continuar.' }
  if (usuario.bloqueado) return { error: 'Tu cuenta está bloqueada: no puedes publicar, votar ni denunciar.' }
  return { usuario }
}

async function administrador(): Promise<Auth> {
  const usuario = await usuarioActual()
  return esAdmin(usuario) ? { usuario: usuario! } : { error: 'No tienes permiso para hacer esto.' }
}

// Revisa el tope por hora y inserta dentro de la misma transacción, con un candado por cuenta
// para que dos envíos simultáneos no se salten el límite.
async function insertarConLimite<T>(
  tabla: 'eventos' | 'actualizaciones',
  usuarioId: string,
  max: number,
  insertar: (c: PoolClient) => Promise<T>,
): Promise<T | null> {
  const cli = await db().connect()
  try {
    await cli.query('begin')
    await cli.query('select pg_advisory_xact_lock(hashtext($1))', [`${tabla}:${usuarioId}`])
    const { rows } = await cli.query(`select count(*)::int as n from ${tabla} where autor = $1 and creado_en > now() - interval '1 hour'`, [usuarioId])
    if (rows[0].n >= max) {
      await cli.query('rollback')
      return null
    }
    const r = await insertar(cli)
    await cli.query('commit')
    return r
  } catch (e) {
    await cli.query('rollback').catch(() => {})
    throw e
  } finally {
    cli.release()
  }
}

export async function crearEvento(_: Resultado, fd: FormData): Promise<Resultado> {
  const a = await escritor()
  if ('error' in a) return a
  const v = validarEvento({ categoria: campo(fd, 'categoria'), texto: campo(fd, 'texto'), referencia: campo(fd, 'referencia'), lat: campo(fd, 'lat'), lng: campo(fd, 'lng') })
  if (!v.ok) return { error: v.error }
  const { categoria, texto, referencia, lat, lng } = v.valor
  const id = await insertarConLimite('eventos', a.usuario.id, LIMITE_EVENTOS_HORA, async (c) => {
    const { rows } = await c.query(
      `insert into eventos (autor, categoria, texto, referencia, lat, lng, expira_en)
       values ($1, $2, $3, $4, $5, $6, now() + make_interval(hours => $7)) returning id`,
      [a.usuario.id, categoria, texto, referencia, lat, lng, vigenciaHoras(categoria)],
    )
    return rows[0].id as string
  })
  if (!id) return { error: `Llegaste al máximo de ${LIMITE_EVENTOS_HORA} publicaciones por hora. Prueba más tarde.` }
  redirect(`/evento/${id}`)
}

export async function votar(_: Resultado, fd: FormData): Promise<Resultado> {
  const a = await escritor()
  if ('error' in a) return a
  const id = campo(fd, 'evento')
  const voto = campo(fd, 'voto')
  if (!esUuid(id) || !['confirma', 'desmiente', 'quitar'].includes(voto)) return { error: 'No se pudo registrar el voto.' }
  const { rows } = await db().query('select autor, (resuelto_en is null and expira_en > now()) as vigente from eventos where id = $1 and oculto_en is null', [id])
  if (!rows[0]) return { error: 'Esta publicación ya no está disponible.' }
  if (rows[0].autor === a.usuario.id) return { error: 'No puedes votar tu propia publicación.' }
  if (!rows[0].vigente) return { error: 'Esta publicación ya no está vigente, no se puede votar.' }
  if (voto === 'quitar') await db().query('delete from votos where evento_id = $1 and usuario = $2', [id, a.usuario.id])
  else
    await db().query(
      `insert into votos (evento_id, usuario, tipo) values ($1, $2, $3)
       on conflict (evento_id, usuario) do update set tipo = excluded.tipo, creado_en = now()`,
      [id, a.usuario.id, voto],
    )
  const { rows: c } = await db().query(
    `select count(*) filter (where tipo = 'confirma')::int as confirmaciones, count(*) filter (where tipo = 'desmiente')::int as desmentidos,
            max(tipo) filter (where usuario = $2) as "miVoto" from votos where evento_id = $1`,
    [id, a.usuario.id],
  )
  return { voto: c[0] }
}

export async function agregarActualizacion(_: Resultado, fd: FormData): Promise<Resultado> {
  const a = await escritor()
  if ('error' in a) return a
  const id = campo(fd, 'evento')
  const v = validarActualizacion(campo(fd, 'texto'))
  if (!esUuid(id)) return { error: 'No se pudo publicar el comentario.' }
  if (!v.ok) return { error: v.error }
  const ok = await insertarConLimite('actualizaciones', a.usuario.id, LIMITE_ACTUALIZACIONES_HORA, async (c) => {
    // Se comenta también en publicaciones resueltas o vencidas, pero no en las ocultas (se evalúa en la misma sentencia que inserta).
    const r = await c.query(
      `insert into actualizaciones (evento_id, autor, texto)
       select id, $2, $3 from eventos where id = $1 and oculto_en is null`,
      [id, a.usuario.id, v.valor],
    )
    return r.rowCount === 1
  })
  if (ok === null) return { error: `Llegaste al máximo de ${LIMITE_ACTUALIZACIONES_HORA} comentarios por hora. Prueba más tarde.` }
  if (!ok) return { error: 'Esta publicación ya no está disponible.' }
  refresh()
  return { ok: 'Comentario publicado.' }
}

export async function resolverEvento(_: Resultado, fd: FormData): Promise<Resultado> {
  const a = await escritor()
  if ('error' in a) return a
  const id = campo(fd, 'evento')
  if (!esUuid(id)) return { error: 'No se pudo marcar como resuelto.' }
  const r = await db().query(
    `update eventos set resuelto_en = now()
     where id = $1 and oculto_en is null and resuelto_en is null and expira_en > now() and (autor = $2 or $3)`,
    [id, a.usuario.id, esAdmin(a.usuario)],
  )
  if (!r.rowCount) return { error: 'Solo quien hizo la publicación o un admin puede marcarla como resuelta, mientras siga vigente.' }
  refresh()
  return null
}

export async function denunciar(_: Resultado, fd: FormData): Promise<Resultado> {
  const a = await escritor()
  if ('error' in a) return a
  const tipo = campo(fd, 'tipo')
  const id = campo(fd, 'id')
  const m = validarMotivo(campo(fd, 'motivo'))
  if (!esUuid(id) || (tipo !== 'evento' && tipo !== 'actualizacion')) return { error: 'No se pudo enviar la denuncia.' }
  if (!m.ok) return { error: m.error }
  const columna = tipo === 'evento' ? 'evento_id' : 'actualizacion_id'
  const tabla = tipo === 'evento' ? 'eventos' : 'actualizaciones'
  const r = await db().query(
    `insert into denuncias (${columna}, usuario, motivo)
     select id, $2, $3 from ${tabla} where id = $1 and oculto_en is null
     on conflict do nothing`,
    [id, a.usuario.id, m.valor],
  )
  if (!r.rowCount) return { error: 'Ya denunciaste esto, o ya no está disponible.' }
  return { ok: 'Gracias. Un admin revisará la publicación.' }
}

// --- Admin ---

export async function ocultar(_: Resultado, fd: FormData): Promise<Resultado> {
  const a = await administrador()
  if ('error' in a) return a
  const tipo = campo(fd, 'tipo')
  const id = campo(fd, 'id')
  const m = validarMotivo(campo(fd, 'motivo'))
  if (!esUuid(id) || (tipo !== 'evento' && tipo !== 'actualizacion')) return { error: 'No se pudo ocultar.' }
  if (!m.ok) return { error: m.error }
  const tabla = tipo === 'evento' ? 'eventos' : 'actualizaciones'
  const columna = tipo === 'evento' ? 'evento_id' : 'actualizacion_id'
  await db().query(`update ${tabla} set oculto_en = now(), oculto_motivo = $2, oculto_por = $3 where id = $1 and oculto_en is null`, [id, m.valor, a.usuario.id])
  await db().query(`update denuncias set resuelta_en = now() where ${columna} = $1 and resuelta_en is null`, [id])
  refresh()
  return null
}

export async function restaurar(_: Resultado, fd: FormData): Promise<Resultado> {
  const a = await administrador()
  if ('error' in a) return a
  const tipo = campo(fd, 'tipo')
  const id = campo(fd, 'id')
  if (!esUuid(id) || (tipo !== 'evento' && tipo !== 'actualizacion')) return { error: 'No se pudo restaurar.' }
  const tabla = tipo === 'evento' ? 'eventos' : 'actualizaciones'
  await db().query(`update ${tabla} set oculto_en = null, oculto_motivo = null, oculto_por = null where id = $1`, [id])
  refresh()
  return null
}

export async function descartarDenuncia(_: Resultado, fd: FormData): Promise<Resultado> {
  const a = await administrador()
  if ('error' in a) return a
  const id = campo(fd, 'id')
  if (!esUuid(id)) return { error: 'No se pudo descartar.' }
  await db().query('update denuncias set resuelta_en = now() where id = $1 and resuelta_en is null', [id])
  refresh()
  return null
}

export async function cambiarBloqueo(_: Resultado, fd: FormData): Promise<Resultado> {
  const a = await administrador()
  if ('error' in a) return a
  const id = campo(fd, 'id')
  const bloquear = campo(fd, 'bloquear') === 'si'
  if (id === a.usuario.id) return { error: 'No puedes bloquear tu propia cuenta.' }
  const r = await db().query('update "user" set bloqueado = $2 where id = $1', [id, bloquear])
  if (!r.rowCount) return { error: 'No encontré esa cuenta.' }
  refresh()
  return null
}
