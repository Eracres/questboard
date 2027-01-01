# 🗡️ QuestBoard

Tablero colaborativo de misiones friki en tiempo real, construido con **Next.js + TypeScript + Tailwind CSS**.

Tus tareas son misiones de gremio: se publican en la **Taberna** 🍺, pasan **En aventura** ⚔️
y terminan en **Botín conseguido** 🏆, donde otorgan XP a su aventurero.

## Demo

https://questboard-rho.vercel.app — pública, sin registro y sin coste.

## Qué incluye

- Tablero con 3 columnas y **drag & drop**, más botones ←/→ accesibles por teclado.
- Crear, editar y retirar misiones con dificultad (fácil/media/épica) y XP según dificultad.
- **Clases de misión** (combate, exploración, diplomacia, artesanía, magia, suministros),
  **prioridades** y **fechas límite** con avisos de vencimiento (vencida / vence hoy / pronto).
- **Buscador y filtros** por aventurero, clase, dificultad, prioridad y solo vencidas;
  orden automático por prioridad y fecha.
- **Estadísticas del gremio**: completadas, XP total, racha de días, por vencer y
  **ranking de la party** con niveles.
- **Logros/insignias** desbloqueables (primera sangre, matadragones, racha ardiente…),
  registrados en la crónica al desbloquearse.
- **Exportar/importar el tablero en JSON** (v7, incluye jugadores, avatares y misiones en equipo; importa versiones anteriores con migración) y **compartir un resumen** del gremio
  (Web Share con copia al portapapeles como fallback).
- **Party editable**: crear, editar y retirar jugadores con nombre, clase/título,
  color y **avatar pixel art 8 bits** (15 personajes (14 de fantasía y Niko Stark con esmoquin) en SVG propio,
  sin imágenes externas, recoloreables con el color del jugador y visibles en
  party, tarjetas, ranking, comentarios y ficha); al retirar un jugador sus
  misiones se reasignan y la party nunca queda vacía. El estado antiguo sin
  jugadores o sin avatar migra a la party demo con avatar según clase/emoji.
- **Perfil por jugador**: XP, nivel y progreso al siguiente, completadas/activas,
  racha, clase favorita y **catálogo de 12 hitos personales** con progreso
  (desbloqueados y bloqueados), registrados en la crónica al conseguirse.
- **Tutorial de primera visita**: guía paso a paso (saltar, anterior/siguiente,
  ver cada parte del tablón), reabrible desde el botón 📖 Tutorial; se recuerda
  en `localStorage`.
- **Comentarios** por misión y **crónica del gremio** (registro de actividad).
- **Empieza de cero**: visitas nuevas con la party y sus avatares, todas las misiones de ejemplo en la Taberna, 0 XP e hitos bloqueados. El botón **🔄 Reiniciar tablero** (arriba, junto a las estadísticas y junto al catálogo de hitos; con confirmación en el mismo sitio) vuelve a cero conservando jugadores, avatares y misiones propias en la Taberna. Si tu navegador trae el progreso de ejemplo de la demo anterior —aunque haya misiones especiales añadidas, comentarios, jugadores personalizados, misiones de ejemplo editadas/borradas o columnas parcialmente cambiadas—, una migración versionada (v2) lo reinicia automáticamente a cero al cargar; el progreso real posterior (misiones propias empezadas/completadas o botín conseguido tras el seed limpio) no se borra automáticamente. No hay base de datos: cada navegador/dispositivo guarda su tablero en su propio `localStorage`, así que el móvil y el ordenador pueden traer estados distintos.
- **Misiones especiales de un clic**: plantillas destacadas (p. ej. 🍇 «Las 12 uvas sin atragantarse», +120 XP, vence el 31 dic 2026 a las 23:59) que se añaden a la Taberna asignadas a Sergio sin duplicarse y sin tocar el progreso guardado. El botón **🤵 Añadir a Niko Stark** crea o actualiza su perfil (avatar pixel con esmoquin, pajarita y reactor ARC) sin duplicarlo ni borrar XP/hitos, y deja las 12 uvas en equipo Sergio + Niko: al completarla, cada uno gana 120 XP y cuenta para sus hitos. El botón **🍇 Añadir a Sweet_chili al equipo** la suma también a las uvas: si su perfil Asesino ya está en el tablero compartido se conserva tal cual y si no, se crea; al completarla, Sergio, Niko y Sweet_chili ganan 120 XP cada uno. La plantilla **👑 «Botín de Reyes»** (+150 XP, vence el 6 ene 2027; prepara carta, zapatos y agua para los camellos la noche del 5) se añade en equipo Sergio + Niko Stark + Sweet_chili creando los perfiles que falten sin duplicados ni tocar el progreso, y se sincroniza en el tablero compartido.
- **Guardado automático del progreso** en `localStorage` (con indicador «Progreso guardado») y **sincronización en tiempo real entre pestañas**
  (`BroadcastChannel` + evento `storage`): abre la demo en dos pestañas y mueve una misión.
- **Tablero compartido de verdad** 👥: crea un tablero compartido y comparte el
  enlace/código de invitación (`QB-XXXX-XXXX-XXXX`) con tu party; quien se una
  desde cualquier móvil verá la misma party, misiones, XP e hitos, con
  sincronización automática cada pocos segundos e indicador de conexión.
  Al crear se sube tu tablero local actual; al unirte se descarga el compartido
  (tu copia local queda como respaldo). Sin cuentas: el código es la credencial,
  se guarda en la base de datos solo como hash SHA-256 y quien lo tenga puede
  entrar, así que compártelo solo con tu party. Los guardados usan concurrencia
  optimista (versión): si dos móviles guardan a la vez, el segundo recibe la
  versión más reciente en vez de pisarla. Puedes salir a local cuando quieras.
  Backend: API de Next.js + Neon PostgreSQL + Drizzle (`shared_boards`: estado
  JSON versionado). Sin `DATABASE_URL` la demo local sigue funcionando y el
  panel compartido avisa de que aún no está activado.
- SEO básico: metadatos, Open Graph, sitemap y robots.
- Tests de la lógica del tablero con `node:test`.

## Activar el tablero compartido (Neon + Vercel)

La demo local no necesita nada. Para compartir entre móviles:

1. En [Neon](https://console.neon.tech) crea un proyecto gratuito nuevo
   (p. ej. `questboard`, región Europa) y copia su cadena de conexión
   *pooled* desde **Connect**. No la pegues en el repo ni en un chat.
2. Crea la tabla: pega `docs/shared-boards.sql` en el **SQL Editor** de Neon
   y ejecútalo (es idempotente), o en local copia `.env.example` a
   `.env.local`, pega ahí la cadena y ejecuta `npm run db:migrate`.
3. En Vercel, proyecto `questboard` → **Settings → Environment Variables**,
   añade `DATABASE_URL` con esa cadena en **Production** y **Preview**.
4. Redespliega (o haz merge de la PR) y en la web pulsa
   **👥 Crear tablero compartido**: se sube tu tablero actual y obtienes el
   código/enlace de invitación para tu party.

## Tiempo real: estado y evolución

El compartido sincroniza por polling (cada 5 s) contra la API con estado
versionado; es suficiente para una party pequeña y gratuito. Evolución posible:
websockets (Pusher/Ably) para inmediatez, presencia en vivo y login opcional
con permisos por tablero.

## Desarrollo

```bash
npm install
npm run dev
npm run typecheck
npm test
npm run build
```

## Roadmap

- Presencia en vivo y sincronización por websockets.
- Login opcional y tableros privados por gremio.
- Notificaciones de vencimiento y misiones recurrentes.
