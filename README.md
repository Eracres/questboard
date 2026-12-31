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
- **Exportar/importar el tablero en JSON** (v4, incluye jugadores y avatares; importa v3/v2/v1 con migración) y **compartir un resumen** del gremio
  (Web Share con copia al portapapeles como fallback).
- **Party editable**: crear, editar y retirar jugadores con nombre, clase/título,
  color y **avatar pixel art 8 bits** (14 personajes de fantasía en SVG propio,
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
- **Empieza de cero**: visitas nuevas con la party y sus avatares, todas las misiones de ejemplo en la Taberna, 0 XP e hitos bloqueados. El botón **🔄 Reiniciar tablero** (con confirmación) vuelve a cero conservando jugadores y avatares; si tu navegador trae el progreso de ejemplo exacto de la demo anterior, una migración versionada lo reinicia automáticamente a cero al cargar (conservando party, avatares y misiones especiales ya añadidas) y no vuelve a tocar tu progreso real posterior; si el estado no es el ejemplo exacto, no se borra nada automáticamente y queda el botón manual.
- **Misiones especiales de un clic**: plantillas destacadas (p. ej. 🍇 «Las 12 uvas sin atragantarse», +120 XP, vence el 31 dic 2026 a las 23:59) que se añaden a la Taberna asignadas a Sergio sin duplicarse y sin tocar el progreso guardado.
- **Guardado automático del progreso** en `localStorage` (con indicador «Progreso guardado») y **sincronización en tiempo real entre pestañas**
  (`BroadcastChannel` + evento `storage`): abre la demo en dos pestañas y mueve una misión.
- SEO básico: metadatos, Open Graph, sitemap y robots.
- Tests de la lógica del tablero con `node:test`.

## Tiempo real real: arquitectura preparada

La demo sincroniza entre pestañas del mismo navegador. Para colaboración entre personas
distintas, la capa de estado (`src/lib/board.ts`, funciones puras) está pensada para
sustituir el transporte local por un servicio de tiempo real sin tocar la UI:

1. **Transporte**: websockets (p. ej. Pusher/Ably) o Supabase Realtime; cada acción
   (`addQuest`, `moveQuest`, `addComment`…) se emite como evento y se aplica con las
   mismas funciones puras en cada cliente.
2. **Persistencia**: base de datos (Postgres) con tablas `boards`, `quests`, `comments`,
   `members` y permisos por tablero.
3. **Presencia**: avatares en vivo de quién está mirando el tablón.
4. **Conflictos**: orden de eventos del servidor como fuente de verdad; la UI ya trata
   el estado como inmutable, así que reconciliar es aplicar eventos en orden.

## Desarrollo

```bash
npm install
npm run dev
npm run typecheck
npm test
npm run build
```

## Roadmap

- Salas compartidas con enlace de invitación y presencia en vivo.
- Login opcional y tableros privados por gremio.
- Notificaciones de vencimiento y misiones recurrentes.
