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
- **Misiones especiales de un clic**: plantillas destacadas (p. ej. 🍇 «Las 12 uvas sin atragantarse», +120 XP, vence el 31 dic 2026 a las 23:59) que se añaden a la Taberna asignadas a Sergio sin duplicarse y sin tocar el progreso guardado. El botón **🤵 Añadir a Niko Stark** crea o actualiza su perfil (avatar pixel con esmoquin, pajarita y reactor ARC) sin duplicarlo ni borrar XP/hitos, y deja las 12 uvas en equipo Sergio + Niko: al completarla, cada uno gana 120 XP y cuenta para sus hitos.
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
