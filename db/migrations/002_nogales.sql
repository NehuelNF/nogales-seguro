-- Tablas propias de Nogales Seguro. SQL estándar, sin extensiones.
--
-- Seguridad: todas las tablas llevan ROW LEVEL SECURITY sin ninguna política.
-- La app se conecta como dueña de las tablas (la dueña no pasa por RLS), así que
-- funciona igual; pero en Supabase la API pública (PostgREST, roles anon y
-- authenticated) queda sin acceso a nada. Todo pasa por el servidor de Next.js.

create table eventos (
  id uuid primary key default gen_random_uuid(),
  autor text not null references "user" (id),
  categoria text not null check (categoria in ('incendio', 'asalto', 'accidente', 'corte', 'ruta', 'mascota', 'otro')),
  texto text not null check (char_length(texto) between 10 and 500),
  referencia text check (referencia is null or char_length(referencia) between 1 and 100),
  -- numeric(6,3): la propia base redondea a 3 decimales (~100 m), así la ubicación
  -- exacta no puede llegar a existir en la tabla, aunque un cliente la envíe.
  lat numeric(6, 3) not null,
  lng numeric(6, 3) not null,
  creado_en timestamptz not null default now(),
  expira_en timestamptz not null,
  resuelto_en timestamptz,
  oculto_en timestamptz,
  oculto_motivo text check (oculto_motivo is null or char_length(oculto_motivo) between 3 and 300),
  oculto_por text references "user" (id),
  es_ejemplo boolean not null default false,
  -- Este CHECK es solo el rectángulo que contiene la comuna; el límite real se comprueba en la app (lib/limite.ts).
  check (lat between -32.810 and -32.591 and lng between -71.319 and -71.034),
  check ((oculto_en is null) = (oculto_motivo is null) and (oculto_en is null) = (oculto_por is null))
);
create index eventos_portada on eventos (expira_en desc) where oculto_en is null;
create index eventos_recientes on eventos (creado_en desc);
create index eventos_por_autor on eventos (autor, creado_en desc);

create table votos (
  evento_id uuid not null references eventos (id) on delete cascade,
  usuario text not null references "user" (id),
  tipo text not null check (tipo in ('confirma', 'desmiente')),
  creado_en timestamptz not null default now(),
  primary key (evento_id, usuario)
);

create table actualizaciones (
  id uuid primary key default gen_random_uuid(),
  evento_id uuid not null references eventos (id) on delete cascade,
  autor text not null references "user" (id),
  texto text not null check (char_length(texto) between 3 and 300),
  creado_en timestamptz not null default now(),
  oculto_en timestamptz,
  oculto_motivo text check (oculto_motivo is null or char_length(oculto_motivo) between 3 and 300),
  oculto_por text references "user" (id),
  check ((oculto_en is null) = (oculto_motivo is null) and (oculto_en is null) = (oculto_por is null))
);
create index actualizaciones_por_evento on actualizaciones (evento_id, creado_en);
create index actualizaciones_por_autor on actualizaciones (autor, creado_en desc);

create table denuncias (
  id uuid primary key default gen_random_uuid(),
  evento_id uuid references eventos (id) on delete cascade,
  actualizacion_id uuid references actualizaciones (id) on delete cascade,
  usuario text not null references "user" (id),
  motivo text not null check (char_length(motivo) between 3 and 300),
  creado_en timestamptz not null default now(),
  resuelta_en timestamptz,
  check ((evento_id is null) <> (actualizacion_id is null))
);
-- Una denuncia por persona y objeto.
create unique index denuncias_unica_evento on denuncias (usuario, evento_id) where evento_id is not null;
create unique index denuncias_unica_actualizacion on denuncias (usuario, actualizacion_id) where actualizacion_id is not null;
create index denuncias_pendientes on denuncias (creado_en) where resuelta_en is null;

alter table eventos enable row level security;
alter table votos enable row level security;
alter table actualizaciones enable row level security;
alter table denuncias enable row level security;
