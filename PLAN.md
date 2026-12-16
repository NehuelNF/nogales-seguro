# Nogales Seguro: plan del proyecto

Última actualización: 16 de diciembre de 2026

## Qué es

Portal web **informativo** donde vecinos de la comuna de Nogales (Región de Valparaíso) avisan y consultan en tiempo real lo que está pasando: incendios, asaltos, accidentes, cortes. Es comunitario, gratuito y sin financiamiento.

**No es** un canal de emergencia ni de denuncia formal.

## Decisiones tomadas

| Tema | Decisión |
|---|---|
| Acusaciones | Se reportan hechos, nunca personas. Sin nombres, patentes, domicilios ni "sospechosos" |
| Ubicación | La persona marca un punto en el mapa. La web nunca pide el GPS |
| Roles | Vecino y admin |
| Emergencias | Por ahora solo al publicar y en "Acerca". La barra con los números volverá en otro apartado, por definir |
| Tecnología | Next.js + Supabase gratis hoy; VPS con PostgreSQL más adelante |
| Fotos | No hay en la primera versión: pueden mostrar caras, patentes o casas |
| Precisión | El punto se redondea a unos 100 metros antes de guardarse. La ubicación exacta nunca existe en la base |
| Moderación | El admin oculta en vez de borrar, dejando el motivo |
| Formato | Muro tipo red social como portada. El mapa es una sección aparte |

## Primera versión (la que se muestra al admin del grupo)

- **Inicio:** muro con las publicaciones de los últimos 7 días, visible sin cuenta. Cada una muestra apodo, hora, categoría, texto, lugar y estado.
- **Mapa:** sección aparte con los avisos activos y el límite de la comuna.
- **Publicar** con cuenta: qué está pasando, categoría y punto en el mapa.
- **Comentarios** en cada publicación, como en un foro.
- "Yo también lo veo" y "No es así", un voto por persona.
- Estados: sin confirmar, confirmado, resuelto y expirado.
- Botón para compartir en WhatsApp.
- Panel de admin: ver denuncias, ocultar publicaciones y bloquear cuentas.
- Números de emergencia al publicar: 131 SAMU, 132 Bomberos, 133 Carabineros, 130 CONAF.
- Eventos de ejemplo, marcados claramente como ejemplo.

**Categorías:** incendio, asalto o robo, accidente, corte de luz o agua, ruta cortada, mascota perdida, otro.

**Antes del piloto con vecinos reales:** notificaciones push, política de privacidad, reglas de uso, eliminación de cuenta, límite de reportes por persona y respaldos.

**Fuera por ahora:** app nativa, chat, fotos, estadísticas, otras comunas y lectura automática del grupo de WhatsApp.

## Tecnología pensada para migrar

| Parte | Hoy (gratis) | En el VPS | Qué hacemos desde ya |
|---|---|---|---|
| Web | Vercel Hobby | Next.js con Node | No usar funciones exclusivas de Vercel |
| Datos | PostgreSQL de Supabase (en el computador, un PostgreSQL local) | PostgreSQL propio | SQL estándar desde el servidor; la estructura se guarda como migraciones en el repositorio |
| Cuentas | Better Auth (librería dentro de la web), guardado en nuestro PostgreSQL | Igual | Las cuentas viajan con la base. Reemplaza a Supabase Auth, que era la parte más trabajosa de migrar |
| Tiempo real | Consulta cada 30 segundos con la página abierta | Igual | No depender de Supabase Realtime |
| Mapa | Leaflet + OpenStreetMap | Igual u otro proveedor | Dirección del mapa configurable |
| Push | Estándar Web Push | Igual | Sin servicios de terceros |

El navegador no consulta la base directamente: todo pasa por el servidor de Next.js, que valida permisos. Las tablas quedan cerradas a la API pública de Supabase.

### Límites de lo gratuito

- **Supabase:** 500 MB de base, 50.000 usuarios activos al mes, 5 GB de tráfico. **Se pausa tras una semana sin actividad** (revisar antes de cada demostración) y **no incluye respaldos** (hay que exportar la base periódicamente). [Precios](https://supabase.com/pricing)
- **Vercel Hobby:** 100 GB de tráfico y 1 millón de ejecuciones al mes, solo para uso no comercial. Si la municipalidad llegara a pagar por el portal, hay que revisar el plan. [Plan](https://vercel.com/docs/plans/hobby) · [Términos](https://vercel.com/terms)
- **OpenStreetMap:** exige atribución visible y puede cortar el acceso sin aviso. [Política](https://operations.osmfoundation.org/policies/tiles/)
- **iPhone:** las notificaciones exigen agregar la web a la pantalla de inicio.

## Protección de datos

- **Hoy rige la Ley 19.628.** La Ley 21.719, más estricta, iba a regir desde el 1 de diciembre de 2026, pero la Ley 21.855 la aplazó al **15 de octubre de 2027**. [Garrigues](https://www.garrigues.com/node/16427) · [Veredictum](https://veredictum.cl/do-2026-11-23-cve-2907953/)
- Diseñamos desde ahora para la ley nueva.
- Se guarda solo correo, apodo, reportes y votos. No se pide RUT, teléfono ni dirección.
- En público se muestra el apodo, nunca el correo.
- El texto libre es el punto débil: alguien puede escribir un nombre o una dirección. Se cubre con una advertencia al publicar, denuncias y moderación.
- Pendiente: revisión de un abogado antes de abrirlo a toda la comuna, por ejemplo en una clínica jurídica universitaria. Este documento no es asesoría legal.

## Comunas con sistemas parecidos

| Comuna | Qué usa | Dato útil |
|---|---|---|
| **Santiago** | VECI STGO, app municipal propia (nov. 2025) | Seguridad, reportes vecinales y avisos por barrio. Aclara que reportar no es una denuncia formal. [Meganoticias](https://www.meganoticias.cl/nacional/507205-municipio-santiago-lanzo-inedita-aplicacion-veci-stgo-28-11-2025.html) |
| **Maipú** | SOSAFE | Renovación por un año en $53.550.000 (junio 2025). Informó 195.172 usuarios activos y más de 8.600 reportes en un mes. [La Batalla](https://www.labatalla.cl/?p=93028) |
| **Providencia** | SOSAFE | Dice haber bajado la llegada de 5 a 3 minutos. Cifra de la propia empresa. [SOSAFE](https://sosafeapp.com/case-studies/providencia) |
| **Siete comunas del sur de Santiago** | Piloto de SOSAFE con Carabineros (2019) | La Cisterna, La Pintana, San Ramón, La Granja, San Miguel, El Bosque y San Joaquín. [T13](https://www.t13.cl/noticia/nacional/app-seguridad-sosafe-y-carabineros-trabajaran-juntos-disminuir-delincuencia-7-comunas) |
| **Quillota** | Número 1528, 24/7 | No es una app: es una línea a la central de cámaras. [G5 Noticias](https://g5noticias.cl/2025/06/25/quillota-lanza-el-1528-nuevo-numero-de-seguridad-24-7-para-toda-la-comuna/) |
| **Concón** | Número \*4122, alarmas comunitarias y patrullaje | Comparte gratis su sistema con otros municipios por convenio. [G5 Noticias](https://g5noticias.cl/2025/06/19/concon-genera-alianzas-de-seguridad-publica-ocho-comunas-firman-convenio-para-replicar-innovador-sistema-municipal/) |

**Nogales:** no encontramos una app municipal, pero eso no prueba que no exista. Hay que preguntarlo.

### Qué aprendemos

1. **Reportar se confunde con denunciar.** Una concejala de Maipú lo planteó como problema de SOSAFE. El aviso informativo debe estar en la pantalla de reporte, no solo al pie.
2. **La seguridad de la app importa tanto como su utilidad.** En 2018 un informe encontró que SOSAFE exponía nombre, correo y GPS exacto, y permitía publicar a nombre de otro. [El Dínamo](https://www.eldinamo.cl/tendencias/2018/01/26/revelan-peligrosa-vulnerabilidad-para-los-usuarios-de-sosafe/) No guardar esos datos es la mejor defensa.
3. **Los municipios pagan por esto**, así que una opción gratuita y local tiene un argumento claro.
4. **Esos sistemas tienen una central que responde; este no.** No hay que prometer respuesta ni patrullas.

### La pregunta que van a hacer: "¿por qué no usar SOSAFE?"

Respuesta propuesta: nace de una comunidad que ya funciona en WhatsApp, es gratis, no pide GPS y se centra solo en Nogales. Antes de la reunión conviene instalar SOSAFE y ver si tiene actividad en la comuna.

## Etapas

1. **Página de demostración** con lo descrito en "Primera versión".
2. **Conversación con el admin del grupo.** Preguntar qué avisos se repiten, qué problemas tiene el grupo, si lo compartiría y quién ayudaría a moderar.
3. **Piloto** con 20 a 30 vecinos durante unas semanas.
4. **Municipalidad**, con resultados del piloto: vecinos activos, eventos confirmados y falsos, y tiempo de moderación. Pedir difusión y un contacto de seguridad pública, no dinero.
5. **Migración a VPS**, cuando haya financiamiento o se superen los límites gratuitos.

## Pendientes

- [ ] Definir en qué apartado vuelven los números de emergencia, antes del piloto con vecinos.
- [ ] Definir al menos dos admins, para no depender de una sola persona.
- [ ] Averiguar el número de seguridad municipal de Nogales.
- [ ] Revisar si SOSAFE tiene actividad en Nogales.
- [ ] Crear cuentas gratuitas en GitHub, Supabase y Vercel (solo para publicar).
