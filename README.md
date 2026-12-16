# Nogales Seguro

Portal informativo (versión de demostración) donde vecinos de la comuna de Nogales avisan y consultan lo que está pasando. No reemplaza a los servicios de emergencia. Next.js 16, PostgreSQL, Better Auth y Leaflet.

## Correrlo

```
npm install
npm run dev
```

Eso levanta un PostgreSQL local (datos en `~/.nogales-seguro/pg`, fuera de OneDrive), aplica las migraciones, carga los eventos de ejemplo si no hay ninguno vigente y abre http://localhost:3000. Con Ctrl+C se cierra todo. No hace falta crear `.env`: el secreto de sesiones se genera en `.env.local`.

La portada (`/`) es el muro de publicaciones; el mapa está en `/mapa`.

Otros comandos: `npm test`, `npm run typecheck`, `npm run build`, `npm start`, `npm run migrate`, `npm run seed` (recrea los eventos de ejemplo).

## Hacerse admin

Crea la cuenta en la web y luego:

```
npm run admin -- tu@correo.cl
```

Es la única forma de ser admin. El panel está en `/admin` (para el resto de las personas esa página no existe).

## Variables de entorno

Ver `.env.example`. En producción son obligatorias `DATABASE_URL`, `BETTER_AUTH_SECRET` y `BETTER_AUTH_URL` (la web falla con un mensaje claro si falta alguna). `NEXT_PUBLIC_TILES_URL` es opcional y se fija al hacer `npm run build`.

## Pasarlo a Supabase o a un VPS

La app solo usa `DATABASE_URL` y SQL estándar; las cuentas viven en la misma base.

```
pg_dump --format=custom --no-owner "$DATABASE_ORIGEN" -f nogales.dump
pg_restore --no-owner --dbname "$DATABASE_DESTINO" nogales.dump
```

Para una base vacía basta `DATABASE_URL=... npm run migrate`. Las tablas llevan RLS sin políticas: en Supabase la API pública queda cerrada y la app entra como dueña de las tablas. Supabase gratis no incluye respaldos: exporta con `pg_dump` cada cierto tiempo. En el VPS, `npm run build` y `npm start` detrás de un proxy con HTTPS.
