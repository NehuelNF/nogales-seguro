import { db } from './db.ts'

// Solo para el panel de admin: aquí sí hay correos.
export async function datosPanel() {
  const [denuncias, eventos, actualizaciones, cuentas] = await Promise.all([
    db().query(
      `select d.id, d.motivo, d.creado_en, d.evento_id, d.actualizacion_id, du.name as denunciante,
              e.categoria, coalesce(e.texto, a.texto) as texto, coalesce(e.oculto_en, a.oculto_en) as oculto_en,
              coalesce(a.evento_id, e.id) as ficha_id
       from denuncias d
       join "user" du on du.id = d.usuario
       left join eventos e on e.id = d.evento_id
       left join actualizaciones a on a.id = d.actualizacion_id
       where d.resuelta_en is null order by d.creado_en`,
    ),
    db().query(
      `select e.id, e.categoria, e.texto, e.creado_en, e.oculto_en, e.oculto_motivo, e.es_ejemplo, u.name as apodo, u.email
       from eventos e join "user" u on u.id = e.autor order by e.creado_en desc limit 40`,
    ),
    db().query(
      `select a.id, a.evento_id, a.texto, a.creado_en, a.oculto_en, a.oculto_motivo, u.name as apodo, u.email
       from actualizaciones a join "user" u on u.id = a.autor order by a.creado_en desc limit 40`,
    ),
    db().query(
      `select id, name as apodo, email, rol, bloqueado, "createdAt" as creado_en from "user"
       where email not like '%@ejemplo.invalid' order by "createdAt" desc limit 100`,
    ),
  ])
  return { denuncias: denuncias.rows, eventos: eventos.rows, actualizaciones: actualizaciones.rows, cuentas: cuentas.rows }
}
