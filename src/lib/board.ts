import { defaultAvatarFor, isAvatarId, type AvatarId } from "./avatars.ts";

export { PIXEL_AVATARS, AVATAR_IDS, isAvatarId, defaultAvatarFor, type AvatarId } from "./avatars.ts";

export type ColumnId = "taberna" | "aventura" | "botin";
export type Difficulty = "facil" | "media" | "epica";
export type QuestTag = "combate" | "exploracion" | "diplomacia" | "artesania" | "magia" | "suministros";
export type Priority = "baja" | "normal" | "alta" | "urgente";

export interface QuestComment { id: string; author: string; text: string; at: number }
export interface Quest {
  id: string; title: string; description: string; column: ColumnId;
  xp: number; difficulty: Difficulty; assignee: string; comments: QuestComment[];
  tag: QuestTag; priority: Priority; dueDate: string | null; completedAt: number | null;
  /** Compañeros de equipo además del asignado: ganan el mismo XP al completar. */
  team?: string[];
}
export interface Adventurer { id: string; name: string; role: string; emoji: string; color: string; avatar: AvatarId }
export type Player = Adventurer;
export interface ActivityItem { id: string; text: string; at: number }
export interface BoardState { quests: Quest[]; activity: ActivityItem[]; players: Adventurer[]; epoch?: number; migrations?: string[] }

/** Migraciones únicas: limpian automáticamente el progreso de ejemplo de la demo antigua. */
export const LEGACY_DEMO_RESET_MIGRATION = "legacy-demo-reset-v1";
export const LEGACY_DEMO_RESET_MIGRATION_V2 = "legacy-demo-reset-v2";
const LEGACY_DEMO_MIGRATIONS = [LEGACY_DEMO_RESET_MIGRATION, LEGACY_DEMO_RESET_MIGRATION_V2];
/**
 * Instante en que el seed limpio sustituyó a la demo empezada (merge de la
 * PR #5, 30 dic 2026 12:02 CET). Una misión seed completada después ya es
 * progreso real de alguien que empezó de cero, no el ejemplo antiguo.
 */
const LEGACY_DEMO_CUTOFF = Date.parse("2026-12-30T12:02:21+01:00");

export const COLUMNS: { id: ColumnId; title: string; emoji: string; hint: string }[] = [
  { id: "taberna", title: "Taberna", emoji: "🍺", hint: "Misiones esperando héroe" },
  { id: "aventura", title: "En aventura", emoji: "⚔️", hint: "La party está en ello" },
  { id: "botin", title: "Botín conseguido", emoji: "🏆", hint: "Misiones completadas" },
];

export const PLAYER_CLASSES = [
  { id: "paladin", label: "Paladín", emoji: "🛡️" }, { id: "mago", label: "Mago", emoji: "🧙" },
  { id: "picaro", label: "Pícaro", emoji: "🌙" }, { id: "barbaro", label: "Bárbaro", emoji: "🪓" },
  { id: "arquero", label: "Arquero", emoji: "🏹" }, { id: "clerigo", label: "Clérigo", emoji: "✨" },
  { id: "bardo", label: "Bardo", emoji: "🎵" }, { id: "druida", label: "Druida", emoji: "🌿" },
  { id: "asesino", label: "Asesino", emoji: "🥷" }, { id: "ingeniero", label: "Ingeniero", emoji: "⚙️" },
] as const;
export const PLAYER_EMOJIS = ["🛡️","🧙","🌙","🪓","🏹","✨","🎵","🌿","🥷","⚙️","🐉","🦊","🐺","🦉","🔥","❄️"];
export const PLAYER_COLORS = ["#f59e0b","#38bdf8","#a78bfa","#34d399","#fb7185","#facc15","#22d3ee","#f97316","#e879f9","#94a3b8"];

export const PARTY: Adventurer[] = [
  { id: "sergio", name: "Sergio", role: "Paladín del código", emoji: "🛡️", color: "#f59e0b", avatar: "paladin" },
  { id: "niko", name: "Niko Stark", role: "Ingeniero de esmoquin y reactor ARC", emoji: "🤵", color: "#38bdf8", avatar: "niko-stark" },
  { id: "luna", name: "Luna", role: "Pícara sigilosa", emoji: "🌙", color: "#a78bfa", avatar: "picaro" },
  { id: "bruno", name: "Bruno", role: "Bárbaro amable", emoji: "🪓", color: "#34d399", avatar: "barbaro" },
];
export const defaultPlayers = (): Adventurer[] => PARTY.map((p) => ({ ...p }));

export const XP_BY_DIFFICULTY: Record<Difficulty, number> = { facil: 50, media: 120, epica: 300 };

/** Participantes de una misión: asignado + equipo, sin duplicados. */
export const questParticipants = (quest: Pick<Quest, "assignee" | "team">): string[] =>
  [...new Set([quest.assignee, ...(quest.team ?? [])])];
export const isQuestForPlayer = (quest: Pick<Quest, "assignee" | "team">, playerId: string): boolean =>
  questParticipants(quest).includes(playerId);

export const TAGS: { id: QuestTag; label: string; emoji: string }[] = [
  { id: "combate", label: "Combate", emoji: "⚔️" },
  { id: "exploracion", label: "Exploración", emoji: "🗺️" },
  { id: "diplomacia", label: "Diplomacia", emoji: "🕊️" },
  { id: "artesania", label: "Artesanía", emoji: "🔨" },
  { id: "magia", label: "Magia", emoji: "🔮" },
  { id: "suministros", label: "Suministros", emoji: "🎒" },
];

export const PRIORITIES: { id: Priority; label: string; emoji: string; weight: number }[] = [
  { id: "urgente", label: "Urgente", emoji: "🚨", weight: 0 },
  { id: "alta", label: "Alta", emoji: "🔥", weight: 1 },
  { id: "normal", label: "Normal", emoji: "➖", weight: 2 },
  { id: "baja", label: "Baja", emoji: "🍃", weight: 3 },
];

export function todayKey(now = Date.now()): string {
  const d = new Date(now);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function addDaysKey(baseKey: string, days: number): string {
  const d = new Date(`${baseKey}T12:00:00`);
  d.setDate(d.getDate() + days);
  return todayKey(d.getTime());
}

export function daysUntilDue(quest: Pick<Quest, "dueDate">, today = todayKey()): number | null {
  if (!quest.dueDate) return null;
  const a = new Date(`${today}T12:00:00`).getTime();
  const b = new Date(`${quest.dueDate}T12:00:00`).getTime();
  if (Number.isNaN(b)) return null;
  return Math.round((b - a) / 86_400_000);
}

export type DueStatus = "vencida" | "hoy" | "pronto" | "ok" | null;
export function dueStatus(quest: Quest, today = todayKey()): DueStatus {
  if (quest.column === "botin") return null;
  const days = daysUntilDue(quest, today);
  if (days === null) return null;
  if (days < 0) return "vencida";
  if (days === 0) return "hoy";
  if (days <= 2) return "pronto";
  return "ok";
}
export const isOverdue = (quest: Quest, today = todayKey()) => dueStatus(quest, today) === "vencida";

const CLEAN_QUESTS: [string,string,string,Difficulty,string,QuestTag,Priority,number|null][] = [
  ["q1","Derrotar al dragón del despliegue","Que producción salga a la primera, sin humo.","epica","sergio","combate","urgente",3],
  ["q2","Explorar la mazmorra del backlog","Ordenar las ideas viejas y rescatar las buenas.","media","luna","exploracion","normal",5],
  ["q3","Poción de café para la party","Sin café no hay aventura que valga.","facil","bruno","suministros","normal",2],
  ["q4","Mapa del tesoro: roadmap Q1","Dibujar el camino del próximo trimestre.","media","niko","exploracion","alta",4],
  ["q5","Forjar la espada del diseño","Nueva identidad visual para el gremio.","media","luna","artesania","alta",6],
  ["q6","Rescatar al cliente en apuros","Ticket urgente nivel jefe final.","epica","sergio","diplomacia","urgente",7],
  ["q7","Hechizo de automatización","Que los informes se generen solos cada lunes.","epica","niko","magia","normal",8],
  ["q8","Negociar con el gremio de diseño","Acordar la paleta antes del viernes.","facil","bruno","diplomacia","baja",9],
];

/** Misiones de ejemplo sin empezar: todas en Taberna, 0 XP, sin comentarios. */
export function cleanQuests(players: Adventurer[], now = Date.now()): Quest[] {
  const today = todayKey(now);
  const byId = new Map(players.map((p) => [p.id, p.id]));
  return CLEAN_QUESTS.map(([id,title,description,difficulty,preferred,tag,priority,dueInDays], i) => ({
    id, title, description, column: "taberna" as ColumnId, difficulty,
    xp: XP_BY_DIFFICULTY[difficulty],
    assignee: byId.get(preferred) ?? players[i % players.length].id,
    comments: [], tag, priority,
    dueDate: dueInDays === null ? null : addDaysKey(today, dueInDays), completedAt: null,
  }));
}

/** Estado inicial limpio: party con avatares, todo por hacer, 0 XP e hitos bloqueados. */
export function seedBoard(now = Date.now()): BoardState {
  const players = defaultPlayers();
  return {
    quests: cleanQuests(players, now),
    activity: [{ id: "a0", text: "🏰 El gremio abrió el tablón de misiones: todo por hacer", at: now }],
    players, epoch: 0, migrations: [...LEGACY_DEMO_MIGRATIONS],
  };
}

const SPECIAL_QUEST_IDS = new Set(["tpl-nochevieja-12-uvas-2026", "tpl-reyes-botin-2027"]);

/** Misiones especiales ya añadidas, devueltas a la Taberna sin progreso. */
function preservedSpecialQuests(state: BoardState, players: Adventurer[]): Quest[] {
  return state.quests
    .filter((q) => SPECIAL_QUEST_IDS.has(q.id))
    .map((q) => ({
      ...q,
      column: "taberna" as ColumnId,
      assignee: players.some((p) => p.id === q.assignee) ? q.assignee : players[0].id,
      ...((q.team ?? []).some((id) => id !== q.assignee && players.some((p) => p.id === id))
        ? { team: (q.team ?? []).filter((id) => id !== q.assignee && players.some((p) => p.id === id)) }
        : {}),
      comments: [],
      completedAt: null,
    }));
}

const SEED_QUEST_IDS = new Set(CLEAN_QUESTS.map(([id]) => id));

/**
 * Misiones propias (ni seed ni especiales) devueltas a la Taberna sin
 * progreso: reiniciar no debe borrar el trabajo que el usuario escribió.
 */
function preservedOwnQuests(state: BoardState, players: Adventurer[]): Quest[] {
  return state.quests
    .filter((q) => !SEED_QUEST_IDS.has(q.id) && !SPECIAL_QUEST_IDS.has(q.id))
    .map((q) => ({
      ...q,
      column: "taberna" as ColumnId,
      assignee: players.some((p) => p.id === q.assignee) ? q.assignee : players[0].id,
      ...((q.team ?? []).some((id) => id !== q.assignee && players.some((p) => p.id === id))
        ? { team: (q.team ?? []).filter((id) => id !== q.assignee && players.some((p) => p.id === id)) }
        : {}),
      comments: [],
      completedAt: null,
    }));
}

/**
 * Reinicia a cero conservando jugadores, avatares, misiones especiales ya
 * añadidas y misiones propias (estas últimas vuelven a la Taberna sin
 * progreso ni comentarios, para que XP/hitos/estadísticas queden a 0).
 */
export function resetBoard(state: BoardState, now = Date.now()): BoardState {
  const players = state.players.length ? state.players.map((p) => ({ ...p })) : defaultPlayers();
  const migrations = [...new Set([...(state.migrations ?? []), ...LEGACY_DEMO_MIGRATIONS])];
  return {
    quests: [...preservedSpecialQuests(state, players), ...preservedOwnQuests(state, players), ...cleanQuests(players, now)],
    activity: [{ id: `a${now}-reset`, text: "🔄 Tablero reiniciado: la aventura empieza de cero", at: now }],
    players,
    migrations,
    // Época del reset: una pestaña antigua con el progreso anterior no puede
    // re-guardarlo encima del tablero a cero (su estado trae época menor).
    epoch: Math.max(now, (state.epoch ?? 0) + 1),
  };
}

/** ¿Trae progreso ya empezado? (para avisar de la demo antigua sin borrar nada) */
export function hasStartedProgress(state: BoardState): boolean {
  return state.quests.some((q) => q.column !== "taberna" || q.completedAt !== null || q.comments.length > 0);
}

/**
 * Columnas originales del seed anterior al reset: q1/q5/q8 en aventura y
 * q3/q6 en botín (350 XP de gremio; para Sergio, q6 completada = 300 XP,
 * nivel 2 e hitos 3/12).
 */
const LEGACY_DEMO_COLUMNS: Record<string, ColumnId> = {
  q1: "aventura", q2: "taberna", q3: "botin", q4: "taberna",
  q5: "aventura", q6: "botin", q7: "taberna", q8: "aventura",
};
const SEED_QUEST_TITLES = new Map(CLEAN_QUESTS.map(([id, title]) => [id, title]));
const normalizeQuestTitle = (title: string) => title.trim().toLowerCase().replace(/\s+/g, " ");
const isSeedQuest = (q: Quest) => SEED_QUEST_TITLES.get(q.id) === q.title;
const isUvasQuest = (q: Quest) => q.id === "tpl-nochevieja-12-uvas-2026" ||
  normalizeQuestTitle(q.title) === normalizeQuestTitle("Las 12 uvas sin atragantarse");
const isReyesQuest = (q: Quest) => q.id === "tpl-reyes-botin-2027" ||
  normalizeQuestTitle(q.title) === normalizeQuestTitle("Botín de Reyes");
const isSpecialQuest = (q: Quest) => SPECIAL_QUEST_IDS.has(q.id) || isUvasQuest(q) || isReyesQuest(q);

/**
 * Firma exacta del seed anterior al reset (migración v1): las 8 misiones de
 * ejemplo intactas, sin comentarios ni misiones propias. Se tolera la misión
 * de las 12 uvas ya añadida y cualquier party/avatar personalizado.
 */
export function isExactLegacyDemo(state: BoardState): boolean {
  if ((state.epoch ?? 0) > 0) return false; // ya hubo un reset: lo que haya es progreso real
  if (state.migrations?.includes(LEGACY_DEMO_RESET_MIGRATION)) return false;
  const seedQuests = state.quests.filter((q) => !SPECIAL_QUEST_IDS.has(q.id));
  const specialQuests = state.quests.filter((q) => SPECIAL_QUEST_IDS.has(q.id));
  if (seedQuests.length !== CLEAN_QUESTS.length) return false;
  if (specialQuests.length > 2) return false;
  if (specialQuests.some((q) => !(
    (q.title === "Las 12 uvas sin atragantarse" && q.xp === 120) ||
    (q.title === "Botín de Reyes" && q.xp === 150)))) return false;
  return CLEAN_QUESTS.every(([id, title, description, difficulty, assignee, tag, priority]) => {
    const q = seedQuests.find((item) => item.id === id);
    return Boolean(q) &&
      q!.title === title && q!.description === description &&
      q!.difficulty === difficulty && q!.xp === XP_BY_DIFFICULTY[difficulty] &&
      q!.assignee === assignee && q!.tag === tag && q!.priority === priority &&
      q!.column === LEGACY_DEMO_COLUMNS[id] && q!.comments.length === 0 &&
      (LEGACY_DEMO_COLUMNS[id] === "botin" ? q!.completedAt !== null : q!.completedAt === null);
  });
}

/**
 * Detección robusta (migración v2) del progreso de ejemplo antiguo, aunque el
 * estado ya no sea exacto. La v1 no reseteó el móvil de Sergio (3/12 hitos,
 * 300 XP, 1 de 3 asignadas con las uvas) porque cualquier variación rompía la
 * firma exacta y, al cargar, la v1 quedó marcada sin resetear. Por eso la v2
 * se ejecuta aunque la v1 conste como aplicada.
 *
 * Se tolera: misión de las 12 uvas añadida, jugadores/avatar/título
 * personalizados, comentarios y crónica, misiones seed editadas (descripción,
 * asignado, clase, prioridad, fecha) o borradas, columnas parcialmente
 * cambiadas y misiones propias aún sin empezar (se conservan en la Taberna).
 *
 * No se toca progreso real inequívoco: epoch > 0 (ya hubo un reset manual),
 * misiones propias/especiales completadas, más botín seed del que
 * traía la demo (q3+q6, 350 XP) o misiones seed completadas después de que
 * el seed limpio sustituyera a la demo empezada.
 */
export function isLegacyDemoProgress(state: BoardState): boolean {
  if ((state.epoch ?? 0) > 0) return false;
  if (state.migrations?.includes(LEGACY_DEMO_RESET_MIGRATION_V2)) return false;
  const seedQuests = state.quests.filter(isSeedQuest);
  const specialQuests = state.quests.filter((q) => !isSeedQuest(q) && isSpecialQuest(q));
  const ownQuests = state.quests.filter((q) => !isSeedQuest(q) && !isSpecialQuest(q));
  // Al menos 3 de las 8 misiones seed reconocibles (id + título), sin duplicados.
  if (seedQuests.length < 3 || new Set(seedQuests.map((q) => q.id)).size !== seedQuests.length) return false;
  if (specialQuests.length > 2) return false;
  // Lo completado tiene que ser seed: una misión propia/especial en botín ya
  // es progreso real y solo lo reinicia el botón manual. Lo propio en marcha
  // sí se devuelve a la Taberna (Sergio pidió todo reseteado, sin borrarlo).
  if ([...ownQuests, ...specialQuests].some((q) => q.column === "botin" || q.completedAt !== null)) return false;
  const completedSeed = seedQuests.filter((q) => q.column === "botin" || q.completedAt !== null);
  const activeSeed = seedQuests.filter((q) => q.column === "aventura");
  if (completedSeed.length === 0 && activeSeed.length === 0) return false; // ya está a cero
  // El botín de la demo era q3 (50 XP) + q6 (300 XP); más que eso es real.
  if (completedSeed.length > 2 || completedSeed.some((q) => q.id !== "q3" && q.id !== "q6")) return false;
  if (completedSeed.reduce((sum, q) => sum + q.xp, 0) > 350) return false;
  if (activeSeed.length > 5) return false;
  // Completada tras el seed limpio = progreso real posterior, no el ejemplo.
  if (completedSeed.some((q) => q.completedAt !== null && q.completedAt > LEGACY_DEMO_CUTOFF)) return false;
  // Firma suficiente: q6 en botín (la captura: 300 XP e hitos 3/12) o una
  // combinación de botín + aventura propia de la demo empezada.
  const q6Done = completedSeed.some((q) => q.id === "q6");
  return q6Done || (completedSeed.length >= 1 && activeSeed.length >= 1);
}

/**
 * ¿Parece progreso de ejemplo? Sirve para ofrecer el aviso manual cuando la
 * migración automática no debe tocar el estado.
 */
export function looksLikeLegacyDemo(state: BoardState): boolean {
  if (isLegacyDemoProgress(state)) return true;
  const demoIds = new Set([...CLEAN_QUESTS.map(([id]) => id), ...SPECIAL_QUEST_IDS]);
  return hasStartedProgress(state) && state.quests.length > 0 &&
    state.quests.every((q) => demoIds.has(q.id));
}

export interface BoardMigrationResult { state: BoardState; migrated: boolean; changed: boolean }

/**
 * Migración versionada al cargar/importar/recibir de otra pestaña:
 * - progreso de ejemplo antiguo (exacto o con variaciones) -> reset
 *   automático a cero conservando party, avatares, las 12 uvas y misiones
 *   propias en la Taberna, sin exigir clic y aunque la v1 ya conste marcada;
 * - cualquier otro estado -> solo se marcan las migraciones como aplicadas,
 *   para no borrar nunca progreso real posterior que se parezca al ejemplo.
 */
export function migrateBoardState(state: BoardState, now = Date.now()): BoardMigrationResult {
  if (state.migrations?.includes(LEGACY_DEMO_RESET_MIGRATION_V2)) {
    return { state, migrated: false, changed: false };
  }
  if (isLegacyDemoProgress(state)) {
    const reset = resetBoard(state, now);
    return {
      state: {
        ...reset,
        activity: [{ id: `a${now}-migracion-demo`, text: "🔄 Progreso de ejemplo de la demo antigua reiniciado automáticamente: estadísticas, XP e hitos a cero", at: now }],
      },
      migrated: true,
      changed: true,
    };
  }
  return {
    state: { ...state, migrations: [...new Set([...(state.migrations ?? []), ...LEGACY_DEMO_MIGRATIONS])] },
    migrated: false,
    changed: true,
  };
}

export interface BoardStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}
export const serializeBoard = (state: BoardState): string => JSON.stringify(state);
export function saveBoard(storage: BoardStorage, key: string, state: BoardState): boolean {
  try { storage.setItem(key, serializeBoard(state)); return true; } catch { return false; }
}
export function loadBoard(storage: BoardStorage, key: string): BoardState | null {
  try { return parseBoard(storage.getItem(key)); } catch { return null; }
}

/** Carga y migra guardando en el acto si la migración cambió algo. */
export function loadBoardAndMigrate(
  storage: BoardStorage, key: string, now = Date.now(),
): (BoardMigrationResult & { state: BoardState }) | null {
  const loaded = loadBoard(storage, key);
  if (!loaded) return null;
  const result = migrateBoardState(loaded, now);
  if (result.changed) saveBoard(storage, key, result.state);
  return result;
}

/** Reinicia y guarda en el acto (sin esperar al efecto de guardado). */
export function resetBoardAndSave(storage: BoardStorage, key: string, state: BoardState, now = Date.now()): BoardState {
  const reset = resetBoard(state, now);
  saveBoard(storage, key, reset);
  return reset;
}

/** ¿Debe aplicarse un estado recibido de otra pestaña? No si es anterior al último reset. */
export function shouldApplyRemoteState(current: BoardState, remote: BoardState): boolean {
  return (remote.epoch ?? 0) >= (current.epoch ?? 0);
}

const log = (state: BoardState, text: string, now: number): ActivityItem[] =>
  [{ id: `a${now}-${state.activity.length}`, text, at: now }, ...state.activity].slice(0, 40);

export interface QuestInput {
  title: string; description: string; difficulty: Difficulty; assignee: string;
  tag?: QuestTag; priority?: Priority; dueDate?: string | null;
}

export function addQuest(state: BoardState, input: QuestInput, now = Date.now()): BoardState {
  const title = input.title.trim();
  if (!title) return state;
  const quest: Quest = {
    id: `q${now}`, title, description: input.description.trim(), column: "taberna",
    difficulty: input.difficulty, xp: XP_BY_DIFFICULTY[input.difficulty], assignee: input.assignee,
    comments: [], tag: input.tag ?? "exploracion", priority: input.priority ?? "normal",
    dueDate: input.dueDate || null, completedAt: null,
  };
  return { ...state, quests: [quest, ...state.quests], activity: log(state, `📜 Nueva misión en la taberna: «${title}»`, now) };
}

/* ---------- Misiones especiales (plantillas de un clic) ---------- */
export interface SpecialQuestTemplate {
  id: string; emoji: string; title: string; description: string;
  difficulty: Difficulty; xp: number; tag: QuestTag; priority: Priority; dueDate: string;
  eventLabel: string;
}

/** Plantillas reutilizables: se añaden al tablero guardado sin tocar el progreso. */
export const SPECIAL_QUEST_TEMPLATES: SpecialQuestTemplate[] = [
  {
    id: "nochevieja-12-uvas-2026",
    emoji: "🍇",
    title: "Las 12 uvas sin atragantarse",
    description: "Misión de Nochevieja: comerse las 12 uvas al ritmo de las campanadas, sin atragantarse, antes de las 23:59 del 31 de diciembre. ¡Feliz año nuevo, héroe! 🎆",
    difficulty: "media",
    xp: 120,
    tag: "suministros",
    priority: "alta",
    dueDate: "2026-12-31",
    eventLabel: "Misión de Nochevieja",
  },
  {
    id: "reyes-botin-2027",
    emoji: "👑",
    title: "Botín de Reyes",
    description: "Misión de Reyes: la noche del 5 de enero deja la carta, los zapatos limpios y agua y algo de comer para los camellos; el 6, a recoger el botín sin pisar el carbón. ¡Que Melchor, Gaspar y Baltasar os traigan buen loot! 🐪",
    difficulty: "media",
    xp: 150,
    tag: "suministros",
    priority: "alta",
    dueDate: "2027-01-06",
    eventLabel: "Misión de Reyes",
  },
];

const templateQuestId = (templateId: string) => `tpl-${templateId}`;
const normalizeTitle = (title: string) => title.trim().toLowerCase().replace(/\s+/g, " ");

/** ¿Ya está esta misión especial en el tablero? (por id de plantilla o por título) */
export function hasSpecialQuest(state: BoardState, templateId: string): boolean {
  const template = SPECIAL_QUEST_TEMPLATES.find((t) => t.id === templateId);
  if (!template) return false;
  return state.quests.some((q) =>
    q.id === templateQuestId(templateId) || normalizeTitle(q.title) === normalizeTitle(template.title));
}

/**
 * Añade una misión especial a la Taberna, asignada a Sergio si está en la
 * party (o al primer jugador). Sin duplicados y sin tocar el progreso.
 */
export function addSpecialQuest(state: BoardState, templateId: string, now = Date.now()): BoardState {
  const template = SPECIAL_QUEST_TEMPLATES.find((t) => t.id === templateId);
  if (!template || hasSpecialQuest(state, templateId)) return state;
  const hero = state.players.find((p) => p.id === "sergio")
    ?? state.players.find((p) => normalizeTitle(p.name) === "sergio")
    ?? state.players[0];
  const companions = state.players.filter((p) => p.id !== hero.id && (isNikoStarkPlayer(p) || isSweetChiliPlayer(p)));
  const quest: Quest = {
    id: templateQuestId(template.id), title: template.title, description: template.description,
    column: "taberna", difficulty: template.difficulty, xp: template.xp,
    assignee: hero.id, team: companions.map((p) => p.id), comments: [], tag: template.tag, priority: template.priority,
    dueDate: template.dueDate, completedAt: null,
  };
  const teamNames = [hero, ...companions].map((p) => `${p.emoji} ${p.name}`).join(" + ");
  return {
    ...state,
    quests: [quest, ...state.quests],
    activity: log(state, `${template.emoji} Misión especial en la taberna: «${template.title}» (+${quest.xp} XP${companions.length ? " para cada uno" : ""}) para ${teamNames}${companions.length ? " en equipo" : ""}`, now),
  };
}

/* ---------- Perfil especial: Niko Stark ---------- */
export const NIKO_STARK_PROFILE = {
  name: "Niko Stark",
  role: "Ingeniero de esmoquin y reactor ARC",
  emoji: "🤵",
  color: "#38bdf8",
  avatar: "niko-stark" as AvatarId,
};
const isNikoName = (name: string) => ["niko", "niko stark"].includes(normalizeTitle(name));
export const isNikoStarkPlayer = (player: Adventurer): boolean =>
  player.avatar === NIKO_STARK_PROFILE.avatar && isNikoName(player.name);
export const hasNikoStark = (state: BoardState): boolean => state.players.some(isNikoStarkPlayer);

/**
 * Crea o actualiza el perfil de Niko Stark en la party guardada, sin
 * duplicados y sin tocar progreso: si ya existe Niko, conserva su id (y con
 * él sus misiones, XP e hitos) y solo actualiza nombre/título/avatar.
 * Además deja la misión de las 12 uvas en equipo Sergio + Niko, añadiéndola
 * si aún no estaba; al completarla, cada uno gana sus 120 XP.
 */
export function addNikoStark(state: BoardState, now = Date.now()): BoardState {
  const existing = state.players.find((p) => p.id === "niko") ?? state.players.find((p) => isNikoName(p.name));
  const nikoId = existing?.id ?? "niko";
  const players = existing
    ? state.players.map((p) => p.id === existing.id ? { ...p, ...NIKO_STARK_PROFILE } : p)
    : [...state.players, { id: nikoId, ...NIKO_STARK_PROFILE }];
  let next: BoardState = { ...state, players };
  if (!hasSpecialQuest(next, "nochevieja-12-uvas-2026")) {
    next = addSpecialQuest(next, "nochevieja-12-uvas-2026", now);
  }
  const sergio = players.find((p) => p.id === "sergio") ?? players.find((p) => normalizeTitle(p.name) === "sergio");
  const leadId = sergio?.id ?? players[0].id;
  next = {
    ...next,
    quests: next.quests.map((q) => isUvasQuest(q)
      ? { ...q, assignee: leadId, team: [...new Set([...questParticipants(q), leadId, nikoId])].filter((id) => id !== leadId && players.some((p) => p.id === id)) }
      : q),
  };
  const already = existing && isNikoStarkPlayer(existing);
  return {
    ...next,
    activity: log(next, already
      ? "🤵 Niko Stark ya estaba en la party: misión de las 12 uvas en equipo con Sergio"
      : "🤵 Niko Stark se une a la party con esmoquin y reactor ARC: misión de las 12 uvas en equipo con Sergio", now),
  };
}

/* ---------- Perfil especial: Sweet_chili en las 12 uvas ---------- */
export const SWEET_CHILI_PROFILE = {
  name: "Sweet_chili",
  role: "Asesino",
  emoji: "🥷",
  color: "#e879f9",
  avatar: "asesino" as AvatarId,
};
const isSweetChiliName = (name: string) =>
  ["sweet_chili", "sweet chili"].includes(normalizeTitle(name).replace(/_/g, " ").replace(/\s+/g, " ").trim())
  || normalizeTitle(name) === "sweet_chili";
export const isSweetChiliPlayer = (player: Adventurer): boolean => isSweetChiliName(player.name);
export const hasSweetChili = (state: BoardState): boolean => state.players.some(isSweetChiliPlayer);

/** La misión de las 12 uvas del tablero, por id de plantilla o por título. */
export const findUvasQuest = (state: BoardState): Quest | undefined =>
  state.quests.find((q) => isUvasQuest(q));

/** ¿Sweet_chili ya forma parte del equipo de las 12 uvas? */
export function sweetChiliInUvasTeam(state: BoardState): boolean {
  const sweet = state.players.find(isSweetChiliPlayer);
  const uvas = findUvasQuest(state);
  return Boolean(sweet && uvas && questParticipants(uvas).includes(sweet.id));
}

/**
 * Añade a Sweet_chili al equipo de las 12 uvas, usable en el tablero ya
 * guardado/compartido: si su perfil ya existe se conserva tal cual (id,
 * avatar, XP e hitos); si aún no está en este tablero se crea como Asesino
 * con su avatar. La misión queda en equipo con Sergio y Niko Stark si están,
 * sin quitar a nadie, sin duplicados y sin tocar el progreso: al completarla
 * cada participante gana sus 120 XP. Sincroniza como cualquier cambio de
 * estado (localStorage + tablero compartido).
 */
export function addSweetChiliToUvas(state: BoardState, now = Date.now()): BoardState {
  const existing = state.players.find(isSweetChiliPlayer);
  let sweetId = existing?.id ?? "sweet-chili";
  if (!existing && state.players.some((p) => p.id === sweetId)) sweetId = `sweet-chili-${now}`;
  const players = existing ? state.players : [...state.players, { id: sweetId, ...SWEET_CHILI_PROFILE }];
  let next: BoardState = { ...state, players };
  if (!hasSpecialQuest(next, "nochevieja-12-uvas-2026")) {
    next = addSpecialQuest(next, "nochevieja-12-uvas-2026", now);
  }
  const sergio = players.find((p) => p.id === "sergio") ?? players.find((p) => normalizeTitle(p.name) === "sergio");
  const niko = players.find((p) => isNikoStarkPlayer(p));
  const leadId = sergio?.id ?? findUvasQuest(next)?.assignee ?? players[0].id;
  const wanted = [leadId, niko?.id, sweetId].filter((id): id is string => Boolean(id));
  next = {
    ...next,
    quests: next.quests.map((q) => isUvasQuest(q)
      ? { ...q, assignee: leadId, team: [...new Set([...questParticipants(q), ...wanted])].filter((id) => id !== leadId && players.some((p) => p.id === id)) }
      : q),
  };
  const alreadyInTeam = Boolean(existing && sweetChiliInUvasTeam(state));
  const teamNames = questParticipants(findUvasQuest(next)!)
    .map((id) => players.find((p) => p.id === id)?.name).filter(Boolean).join(" + ");
  return {
    ...next,
    activity: log(next, alreadyInTeam
      ? `🥷 Sweet_chili ya estaba en el equipo de las 12 uvas (${teamNames}): +120 XP para cada uno`
      : existing
        ? `🥷 Sweet_chili se une al equipo de las 12 uvas (${teamNames}): +120 XP para cada uno`
        : `🥷 Sweet_chili entra en la party como Asesino y se une al equipo de las 12 uvas (${teamNames}): +120 XP para cada uno`, now),
  };
}

/* ---------- Misión especial: Botín de Reyes en equipo ---------- */
export const REYES_TEMPLATE_ID = "reyes-botin-2027";

/** La misión del Botín de Reyes del tablero, por id de plantilla o por título. */
export const findReyesQuest = (state: BoardState): Quest | undefined =>
  state.quests.find((q) => isReyesQuest(q));

const findSergio = (players: Adventurer[]) =>
  players.find((p) => p.id === "sergio") ?? players.find((p) => normalizeTitle(p.name) === "sergio");

/** ¿El Botín de Reyes ya está en equipo Sergio + Niko Stark + Sweet_chili? */
export function reyesTeamReady(state: BoardState): boolean {
  const quest = findReyesQuest(state);
  const sergio = findSergio(state.players);
  const niko = state.players.find(isNikoStarkPlayer);
  const sweet = state.players.find(isSweetChiliPlayer);
  return Boolean(quest && sergio && niko && sweet &&
    [sergio.id, niko.id, sweet.id].every((id) => questParticipants(quest).includes(id)));
}

/**
 * Añade el Botín de Reyes en equipo Sergio + Niko Stark + Sweet_chili,
 * usable en el tablero ya guardado/compartido: crea los perfiles que falten
 * (Sergio Paladín, Niko Stark con esmoquin y reactor, Sweet_chili Asesino)
 * sin duplicados y conservando id, avatar, XP e hitos de los que ya estén.
 * Si la misión ya existe (por plantilla o creada a mano) no se duplica: se
 * completa su equipo conservando columna, comentarios y progreso. Al
 * completarla, cada uno gana +150 XP. Sincroniza como cualquier cambio de
 * estado (localStorage + tablero compartido).
 */
export function addBotinDeReyes(state: BoardState, now = Date.now()): BoardState {
  if (reyesTeamReady(state)) return state;
  let players = [...state.players];
  const ensure = (found: Adventurer | undefined, profile: Omit<Adventurer, "id">, preferredId: string, update = false): string => {
    if (found) {
      if (update) players = players.map((p) => p.id === found.id ? { ...p, ...profile } : p);
      return found.id;
    }
    let id = preferredId;
    if (players.some((p) => p.id === id)) id = `${preferredId}-${now}`;
    players = [...players, { id, ...profile }];
    return id;
  };
  const sergioId = ensure(findSergio(players),
    { name: "Sergio", role: "Paladín del código", emoji: "🛡️", color: "#f59e0b", avatar: "paladin" }, "sergio");
  const nikoFound = players.find((p) => p.id === "niko") ?? players.find((p) => isNikoName(p.name));
  const nikoId = ensure(nikoFound, { ...NIKO_STARK_PROFILE }, "niko", true);
  const sweetId = ensure(players.find(isSweetChiliPlayer), { ...SWEET_CHILI_PROFILE }, "sweet-chili");

  let next: BoardState = { ...state, players };
  if (!hasSpecialQuest(next, REYES_TEMPLATE_ID)) {
    next = addSpecialQuest(next, REYES_TEMPLATE_ID, now);
  }
  const wanted = [sergioId, nikoId, sweetId];
  next = {
    ...next,
    quests: next.quests.map((q) => isReyesQuest(q)
      ? { ...q, xp: 150, dueDate: q.dueDate ?? "2027-01-06", assignee: sergioId,
          team: [...new Set([...questParticipants(q), ...wanted])].filter((id) => id !== sergioId && players.some((p) => p.id === id)) }
      : q),
  };
  return {
    ...next,
    activity: log(next, "👑 Botín de Reyes en equipo (Sergio + Niko Stark + Sweet_chili): +150 XP para cada uno el 6 de enero", now),
  };
}

export function moveQuest(state: BoardState, questId: string, to: ColumnId, now = Date.now()): BoardState {
  const quest = state.quests.find((x) => x.id === questId);
  if (!quest || quest.column === to) return state;
  const col = COLUMNS.find((c) => c.id === to)!;
  const before = new Set(unlockedAchievements(state).filter((a) => a.unlocked).map((a) => a.id));
  const participants = questParticipants(quest);
  const heroBefore = new Map(participants.map((id) => [id, new Set(playerAchievements(state, id).filter((a) => a.unlocked).map((a) => a.id))]));
  const next: BoardState = {
    ...state,
    quests: state.quests.map((x) => (x.id === questId
      ? { ...x, column: to, completedAt: to === "botin" ? now : null } : x)),
    activity: state.activity,
  };
  const teamNames = participants.map((id) => state.players.find((p) => p.id === id)?.name).filter(Boolean).join(" + ");
  const text = to === "botin"
    ? `🏆 «${quest.title}» completada${participants.length > 1 ? ` en equipo (${teamNames})` : ""}: +${quest.xp} XP${participants.length > 1 ? " para cada uno" : " de botín"}`
    : `${col.emoji} «${quest.title}» pasa a ${col.title}`;
  let activity = log(state, text, now);
  for (const a of unlockedAchievements(next)) {
    if (a.unlocked && !before.has(a.id)) {
      activity = [{ id: `a${now}-logro-${a.id}`, text: `🎖️ Logro desbloqueado: ${a.emoji} ${a.name}`, at: now }, ...activity].slice(0, 40);
    }
  }
  for (const participantId of participants) {
    const hero = state.players.find((p) => p.id === participantId);
    for (const a of playerAchievements(next, participantId)) {
      if (a.unlocked && !heroBefore.get(participantId)?.has(a.id)) {
        activity = [activity[0], { id: `a${now}-hito-${participantId}-${a.id}`, text: `🏅 ${hero?.emoji ?? "🧭"} ${hero?.name ?? "Aventurero"} consigue el hito: ${a.emoji} ${a.name}`, at: now }, ...activity.slice(1)].slice(0, 40);
      }
    }
  }
  return { ...next, activity };
}

export function updateQuest(state: BoardState, questId: string,
  patch: Partial<Pick<Quest, "title" | "description" | "assignee" | "difficulty" | "tag" | "priority" | "dueDate">>,
  now = Date.now()): BoardState {
  return {
    ...state,
    quests: state.quests.map((x) => {
      if (x.id !== questId) return x;
      const next = { ...x, ...patch, title: (patch.title ?? x.title).trim() || x.title, dueDate: patch.dueDate === undefined ? x.dueDate : patch.dueDate || null };
      next.team = (x.team ?? []).filter((id) => id !== next.assignee);
      if (patch.difficulty) next.xp = XP_BY_DIFFICULTY[patch.difficulty];
      return next;
    }),
    activity: log(state, `✏️ Misión actualizada`, now),
  };
}

export function deleteQuest(state: BoardState, questId: string, now = Date.now()): BoardState {
  const quest = state.quests.find((x) => x.id === questId);
  if (!quest) return state;
  return { ...state, quests: state.quests.filter((x) => x.id !== questId), activity: log(state, `🗑️ Misión retirada: «${quest.title}»`, now) };
}

export function addComment(state: BoardState, questId: string, author: string, text: string, now = Date.now()): BoardState {
  const clean = text.trim();
  if (!clean) return state;
  return {
    ...state,
    quests: state.quests.map((x) => x.id === questId
      ? { ...x, comments: [...x.comments, { id: `c${now}`, author, text: clean, at: now }] } : x),
    activity: log(state, `💬 ${author} comentó en una misión`, now),
  };
}

export function partyXp(state: BoardState, adventurerId: string): number {
  return state.quests.filter((q) => q.column === "botin" && isQuestForPlayer(q, adventurerId))
    .reduce((sum, q) => sum + q.xp, 0);
}

export function levelFromXp(xp: number): number {
  return Math.floor(Math.sqrt(Math.max(0, xp) / 100)) + 1;
}

/* ---------- Filtros y orden ---------- */
export interface QuestFilters {
  query?: string; assignee?: string; tag?: QuestTag | ""; difficulty?: Difficulty | "";
  priority?: Priority | ""; onlyOverdue?: boolean;
}

export function filterQuests(quests: Quest[], filters: QuestFilters, today = todayKey()): Quest[] {
  const query = (filters.query ?? "").trim().toLowerCase();
  return quests.filter((q) => {
    if (query && !`${q.title} ${q.description}`.toLowerCase().includes(query)) return false;
    if (filters.assignee && !isQuestForPlayer(q, filters.assignee)) return false;
    if (filters.tag && q.tag !== filters.tag) return false;
    if (filters.difficulty && q.difficulty !== filters.difficulty) return false;
    if (filters.priority && q.priority !== filters.priority) return false;
    if (filters.onlyOverdue && !isOverdue(q, today)) return false;
    return true;
  });
}

const priorityWeight = (p: Priority) => PRIORITIES.find((x) => x.id === p)?.weight ?? 2;
export function sortQuests(quests: Quest[]): Quest[] {
  return [...quests].sort((a, b) =>
    priorityWeight(a.priority) - priorityWeight(b.priority) ||
    (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999") ||
    b.xp - a.xp);
}

/* ---------- Estadísticas y logros ---------- */
export interface GuildStats {
  total: number; completed: number; completionRate: number; totalXp: number;
  overdue: number; dueSoon: number; byColumn: Record<ColumnId, number>;
  ranking: { adventurer: Adventurer; xp: number; level: number; completed: number }[];
  streakDays: number; completedLast7Days: number;
}

export function completionStreak(state: BoardState, now = Date.now()): number {
  const days = new Set(state.quests.filter((q) => q.completedAt).map((q) => todayKey(q.completedAt!)));
  let cursor = todayKey(now);
  if (!days.has(cursor)) cursor = addDaysKey(cursor, -1);
  let streak = 0;
  while (days.has(cursor)) { streak += 1; cursor = addDaysKey(cursor, -1); }
  return streak;
}

export function guildStats(state: BoardState, now = Date.now()): GuildStats {
  const today = todayKey(now);
  const completed = state.quests.filter((q) => q.column === "botin");
  const byColumn = { taberna: 0, aventura: 0, botin: 0 } as Record<ColumnId, number>;
  for (const q of state.quests) byColumn[q.column] += 1;
  return {
    total: state.quests.length,
    completed: completed.length,
    completionRate: state.quests.length ? Math.round((completed.length / state.quests.length) * 100) : 0,
    totalXp: completed.reduce((s, q) => s + q.xp * questParticipants(q).length, 0),
    overdue: state.quests.filter((q) => isOverdue(q, today)).length,
    dueSoon: state.quests.filter((q) => ["hoy", "pronto"].includes(dueStatus(q, today) ?? "")).length,
    byColumn,
    ranking: state.players.map((adventurer) => {
      const xp = partyXp(state, adventurer.id);
      return { adventurer, xp, level: levelFromXp(xp), completed: completed.filter((q) => isQuestForPlayer(q, adventurer.id)).length };
    }).sort((a, b) => b.xp - a.xp || b.completed - a.completed),
    streakDays: completionStreak(state, now),
    completedLast7Days: completed.filter((q) => q.completedAt && now - q.completedAt < 7 * 86_400_000).length,
  };
}

export interface Achievement { id: string; name: string; emoji: string; hint: string; unlocked: boolean }
export function unlockedAchievements(state: BoardState, now = Date.now()): Achievement[] {
  const stats = guildStats(state, now);
  const epicDone = state.quests.some((q) => q.column === "botin" && q.difficulty === "epica");
  const allPartyScored = stats.ranking.length > 0 && stats.ranking.every((r) => r.completed > 0);
  const defs: [string, string, string, string, boolean][] = [
    ["primera-sangre", "Primera sangre", "🩸", "Completa tu primera misión", stats.completed >= 1],
    ["cazador", "Cazador de misiones", "🏹", "Completa 5 misiones", stats.completed >= 5],
    ["leyenda", "Leyenda del gremio", "👑", "Completa 10 misiones", stats.completed >= 10],
    ["botin-500", "Cofre lleno", "💰", "Acumula 500 XP de botín", stats.totalXp >= 500],
    ["botin-1500", "Tesoro del dragón", "🐉", "Acumula 1.500 XP de botín", stats.totalXp >= 1500],
    ["matadragones", "Matadragones", "🐲", "Completa una misión épica", epicDone],
    ["party-unida", "Party unida", "🤝", "Cada aventurero completa una misión", allPartyScored],
    ["racha-3", "Racha ardiente", "🔥", "Completa misiones 3 días seguidos", stats.streakDays >= 3],
    ["sin-vencidas", "Reloj de arena", "⏳", "Ten 5+ misiones y ninguna vencida", stats.total >= 5 && stats.overdue === 0],
  ];
  return defs.map(([id, name, emoji, hint, unlocked]) => ({ id, name, emoji, hint, unlocked }));
}

/* ---------- Exportar / importar / compartir ---------- */
export function exportBoard(state: BoardState, now = Date.now()): string {
  return JSON.stringify({ app: "questboard", version: 7, exportedAt: new Date(now).toISOString(), state }, null, 2);
}

function normalizeQuest(raw: unknown, players: Adventurer[] = PARTY): Quest | null {
  if (!raw || typeof raw !== "object") return null;
  const q = raw as Partial<Quest>;
  if (typeof q.id !== "string" || typeof q.title !== "string" || !q.title.trim()) return null;
  if (!COLUMNS.some((c) => c.id === q.column)) return null;
  const difficulty: Difficulty = q.difficulty === "facil" || q.difficulty === "epica" ? q.difficulty : "media";
  return {
    id: q.id, title: q.title, description: typeof q.description === "string" ? q.description : "",
    column: q.column as ColumnId, difficulty,
    xp: typeof q.xp === "number" && q.xp > 0 ? q.xp : XP_BY_DIFFICULTY[difficulty],
    assignee: typeof q.assignee === "string" && players.some((a) => a.id === q.assignee) ? q.assignee : players[0].id,
    ...(Array.isArray(q.team) && q.team.length
      ? { team: [...new Set(q.team.filter((id): id is string => typeof id === "string" && id !== q.assignee && players.some((a) => a.id === id)))] }
      : {}),
    comments: Array.isArray(q.comments) ? q.comments.filter((c) => c && typeof c.text === "string")
      .map((c, i) => ({ id: typeof c.id === "string" ? c.id : `c${i}`, author: String(c.author ?? "Aventurero"), text: c.text, at: typeof c.at === "number" ? c.at : 0 })) : [],
    tag: TAGS.some((t) => t.id === q.tag) ? (q.tag as QuestTag) : "exploracion",
    priority: PRIORITIES.some((p) => p.id === q.priority) ? (q.priority as Priority) : "normal",
    dueDate: typeof q.dueDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(q.dueDate) ? q.dueDate : null,
    completedAt: typeof q.completedAt === "number" ? q.completedAt : null,
  };
}

export function parseBoard(raw: string | null): BoardState | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as Partial<BoardState>;
    if (!Array.isArray(data.quests) || !Array.isArray(data.activity)) return null;
    const players = normalizePlayers(data.players);
    const quests = data.quests.map((q) => normalizeQuest(q, players));
    if (quests.some((q) => q === null)) return null;
    return {
      players,
      epoch: typeof data.epoch === "number" && data.epoch > 0 ? data.epoch : 0,
      migrations: Array.isArray(data.migrations)
        ? [...new Set(data.migrations.filter((m): m is string => typeof m === "string"))]
        : [],
      quests: quests as Quest[],
      activity: data.activity.filter((a) => a && typeof a.text === "string")
        .map((a, i) => ({ id: typeof a.id === "string" ? a.id : `a${i}`, text: a.text, at: typeof a.at === "number" ? a.at : 0 })),
    };
  } catch { return null; }
}

export function importBoard(raw: string, now = Date.now()): BoardState | null {
  try {
    const data = JSON.parse(raw) as { app?: string; state?: unknown };
    const inner = data && typeof data === "object" && "state" in data ? data.state : data;
    const parsed = parseBoard(JSON.stringify(inner));
    // Un export antiguo con el progreso de ejemplo exacto entra ya a cero;
    // cualquier progreso real importado se conserva y queda marcado.
    return parsed ? migrateBoardState(parsed, now).state : null;
  } catch { return null; }
}

export function boardSummary(state: BoardState, now = Date.now()): string {
  const stats = guildStats(state, now);
  const lines = [
    "🗡️ QuestBoard — resumen del gremio",
    `🍺 Taberna: ${stats.byColumn.taberna} · ⚔️ En aventura: ${stats.byColumn.aventura} · 🏆 Botín: ${stats.byColumn.botin}`,
    `⭐ XP total: ${stats.totalXp} · Completadas: ${stats.completed}/${stats.total} (${stats.completionRate}%)`,
    stats.overdue ? `🚨 Misiones vencidas: ${stats.overdue}` : "✅ Sin misiones vencidas",
    `🔥 Racha: ${stats.streakDays} día(s) · Últimos 7 días: ${stats.completedLast7Days} completadas`,
    "🏅 Ranking: " + stats.ranking.map((r) => `${r.adventurer.emoji} ${r.adventurer.name} Nv.${r.level} (${r.xp} XP)`).join(" · "),
  ];
  const urgent = sortQuests(state.quests.filter((q) => q.column !== "botin")).slice(0, 3);
  if (urgent.length) lines.push("🎯 Próximas gestas: " + urgent.map((q) => `«${q.title}»`).join(", "));
  return lines.join("\n");
}


/* ---------- Jugadores / party editable ---------- */
export function normalizePlayers(raw: unknown): Adventurer[] {
  if (!Array.isArray(raw)) return defaultPlayers();
  const seen = new Set<string>();
  const players: Adventurer[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const p = item as Partial<Adventurer>;
    if (typeof p.id !== "string" || !p.id.trim() || seen.has(p.id)) continue;
    if (typeof p.name !== "string" || !p.name.trim()) continue;
    seen.add(p.id);
    const fallback = PARTY.find((x) => x.id === p.id);
    players.push({
      id: p.id,
      name: p.name.trim().slice(0, 40),
      role: typeof p.role === "string" && p.role.trim() ? p.role.trim().slice(0, 60) : (fallback?.role ?? "Aventurero"),
      emoji: typeof p.emoji === "string" && p.emoji.trim() ? p.emoji.trim().slice(0, 8) : (fallback?.emoji ?? "🧭"),
      color: typeof p.color === "string" && /^#[0-9a-fA-F]{6}$/.test(p.color) ? p.color : (fallback?.color ?? PLAYER_COLORS[players.length % PLAYER_COLORS.length]),
      avatar: isAvatarId(p.avatar) ? p.avatar : (fallback?.avatar ?? defaultAvatarFor(
        typeof p.role === "string" ? p.role : "", typeof p.emoji === "string" ? p.emoji : "")),
    });
  }
  return players.length ? players : defaultPlayers();
}

export interface PlayerInput { name: string; role?: string; emoji?: string; color?: string; avatar?: AvatarId }

export function addPlayer(state: BoardState, input: PlayerInput, now = Date.now()): BoardState {
  const name = input.name.trim().slice(0, 40);
  if (!name) return state;
  let id = `p${now}`;
  let n = 1;
  while (state.players.some((p) => p.id === id)) id = `p${now}-${n++}`;
  const player: Adventurer = {
    id, name,
    role: input.role?.trim().slice(0, 60) || "Aventurero",
    emoji: input.emoji?.trim().slice(0, 8) || "🧭",
    color: input.color && /^#[0-9a-fA-F]{6}$/.test(input.color) ? input.color : PLAYER_COLORS[state.players.length % PLAYER_COLORS.length],
    avatar: isAvatarId(input.avatar) ? input.avatar : defaultAvatarFor(input.role ?? "", input.emoji ?? ""),
  };
  return { ...state, players: [...state.players, player], activity: log(state, `🧭 ${player.emoji} ${player.name} se une a la party como ${player.role}`, now) };
}

export function updatePlayer(state: BoardState, playerId: string, patch: Partial<PlayerInput>, now = Date.now()): BoardState {
  if (!state.players.some((p) => p.id === playerId)) return state;
  const players = state.players.map((p) => p.id !== playerId ? p : {
    ...p,
    name: patch.name?.trim().slice(0, 40) || p.name,
    role: patch.role === undefined ? p.role : patch.role.trim().slice(0, 60) || p.role,
    emoji: patch.emoji?.trim().slice(0, 8) || p.emoji,
    color: patch.color && /^#[0-9a-fA-F]{6}$/.test(patch.color) ? patch.color : p.color,
    avatar: isAvatarId(patch.avatar) ? patch.avatar : p.avatar,
  });
  const hero = players.find((p) => p.id === playerId)!;
  return { ...state, players, activity: log(state, `✏️ Ficha actualizada: ${hero.emoji} ${hero.name} (${hero.role})`, now) };
}

/** Retira un jugador; sus misiones pasan al primer jugador restante. Nunca deja la party vacía. */
export function deletePlayer(state: BoardState, playerId: string, now = Date.now()): BoardState {
  const hero = state.players.find((p) => p.id === playerId);
  if (!hero || state.players.length <= 1) return state;
  const players = state.players.filter((p) => p.id !== playerId);
  const heir = players[0];
  const reassigned = state.quests.filter((q) => q.assignee === playerId).length;
  return {
    ...state,
    players,
    quests: state.quests.map((q) => {
      const assignee = q.assignee === playerId ? heir.id : q.assignee;
      return { ...q, assignee, team: (q.team ?? []).filter((id) => id !== playerId && id !== assignee) };
    }),
    activity: log(state, `👋 ${hero.emoji} ${hero.name} deja la party${reassigned ? `; ${reassigned} misión(es) pasan a ${heir.emoji} ${heir.name}` : ""}`, now),
  };
}

/* ---------- Perfil e hitos por jugador ---------- */
export interface PlayerStats {
  player: Adventurer; xp: number; level: number; xpToNextLevel: number; levelProgress: number;
  assigned: number; active: number; completed: number; epicCompleted: number; urgentCompleted: number;
  comments: number; streakDays: number; favoriteTag: QuestTag | null; completedLast7Days: number;
}

export function playerStreak(state: BoardState, playerId: string, now = Date.now()): number {
  const days = new Set(state.quests.filter((q) => isQuestForPlayer(q, playerId) && q.completedAt).map((q) => todayKey(q.completedAt!)));
  let cursor = todayKey(now);
  if (!days.has(cursor)) cursor = addDaysKey(cursor, -1);
  let streak = 0;
  while (days.has(cursor)) { streak += 1; cursor = addDaysKey(cursor, -1); }
  return streak;
}

export function playerStats(state: BoardState, playerId: string, now = Date.now()): PlayerStats | null {
  const player = state.players.find((p) => p.id === playerId);
  if (!player) return null;
  const mine = state.quests.filter((q) => isQuestForPlayer(q, playerId));
  const done = mine.filter((q) => q.column === "botin");
  const xp = done.reduce((sum, q) => sum + q.xp, 0);
  const level = levelFromXp(xp);
  const levelFloor = 100 * (level - 1) ** 2;
  const levelCeil = 100 * level ** 2;
  const tagCounts = new Map<QuestTag, number>();
  for (const q of done) tagCounts.set(q.tag, (tagCounts.get(q.tag) ?? 0) + 1);
  const favoriteTag = [...tagCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  return {
    player, xp, level,
    xpToNextLevel: Math.max(0, levelCeil - xp),
    levelProgress: Math.min(100, Math.round(((xp - levelFloor) / Math.max(1, levelCeil - levelFloor)) * 100)),
    assigned: mine.length,
    active: mine.filter((q) => q.column === "aventura").length,
    completed: done.length,
    epicCompleted: done.filter((q) => q.difficulty === "epica").length,
    urgentCompleted: done.filter((q) => q.priority === "urgente").length,
    comments: state.quests.reduce((sum, q) => sum + q.comments.filter((c) => c.author === player.name).length, 0),
    streakDays: playerStreak(state, playerId, now),
    favoriteTag,
    completedLast7Days: done.filter((q) => q.completedAt && now - q.completedAt < 7 * 86_400_000).length,
  };
}

export interface PlayerAchievement extends Achievement { progress: number; target: number; progressLabel: string }

export function playerAchievements(state: BoardState, playerId: string, now = Date.now()): PlayerAchievement[] {
  const stats = playerStats(state, playerId, now);
  if (!stats) return [];
  const distinctTags = new Set(state.quests.filter((q) => isQuestForPlayer(q, playerId) && q.column === "botin").map((q) => q.tag)).size;
  const defs: [string, string, string, string, number, number][] = [
    ["primer-botin", "Primer botín", "🎒", "Completa tu primera misión", stats.completed, 1],
    ["cazador-personal", "Cazador en solitario", "🏹", "Completa 5 misiones", stats.completed, 5],
    ["leyenda-personal", "Leyenda viviente", "👑", "Completa 10 misiones", stats.completed, 10],
    ["xp-500", "Bolsa llena", "💰", "Acumula 500 XP personales", stats.xp, 500],
    ["xp-1500", "Tesoro personal", "🐉", "Acumula 1.500 XP personales", stats.xp, 1500],
    ["epica-personal", "Matadragones", "🐲", "Completa una misión épica", stats.epicCompleted, 1],
    ["urgente-personal", "Héroe de emergencia", "🚨", "Completa una misión urgente", stats.urgentCompleted, 1],
    ["racha-personal", "Racha ardiente", "🔥", "Completa misiones 3 días seguidos", stats.streakDays, 3],
    ["versatil", "Versátil", "🧭", "Completa misiones de 3 clases distintas", distinctTags, 3],
    ["bardo-personal", "Voz del gremio", "🎵", "Escribe 5 comentarios", stats.comments, 5],
    ["nivel-5", "Aventurero veterano", "⭐", "Alcanza el nivel 5", stats.level, 5],
    ["semana-heroica", "Semana heroica", "📅", "Completa 3 misiones en 7 días", stats.completedLast7Days, 3],
  ];
  return defs.map(([id, name, emoji, hint, progress, target]) => ({
    id, name, emoji, hint,
    progress: Math.min(progress, target), target,
    unlocked: progress >= target,
    progressLabel: `${Math.min(progress, target)}/${target}`,
  }));
}

/* ---------- Tutorial ---------- */
export interface TutorialStep { id: string; emoji: string; title: string; body: string; anchor: string }
export const TUTORIAL_STEPS: TutorialStep[] = [
  { id: "bienvenida", emoji: "🏰", title: "Bienvenido al gremio", body: "QuestBoard convierte tus tareas en misiones. Todo se guarda en tu navegador y se sincroniza entre pestañas, sin registro.", anchor: "tablero" },
  { id: "columnas", emoji: "🍺", title: "Tres columnas, una aventura", body: "Las misiones nacen en la Taberna, pasan a En aventura y terminan en Botín conseguido. Arrástralas o usa las flechas ← →.", anchor: "tablero" },
  { id: "crear", emoji: "📜", title: "Publica una misión", body: "Usa el formulario para crear misiones con clase, dificultad, prioridad, fecha límite y jugador asignado. Al completarlas, el jugador gana XP.", anchor: "quest-form" },
  { id: "jugadores", emoji: "🧭", title: "Tu party, tus reglas", body: "Añade, edita o retira jugadores con su clase, avatar y color. Pulsa una ficha para ver su perfil, estadísticas e hitos.", anchor: "party" },
  { id: "hitos", emoji: "🏅", title: "Hitos y logros", body: "Cada jugador tiene su catálogo de hitos con progreso, y el gremio desbloquea logros compartidos. Completa misiones para coleccionarlos.", anchor: "hitos" },
  { id: "filtros", emoji: "🔎", title: "Busca y filtra", body: "Filtra por jugador, clase, dificultad, prioridad o misiones vencidas. También puedes exportar, importar y compartir el resumen del gremio.", anchor: "filtros" },
];
export const clampTutorialStep = (step: number) => Math.max(0, Math.min(TUTORIAL_STEPS.length - 1, Math.trunc(step) || 0));
export const nextTutorialStep = (step: number) => clampTutorialStep(step + 1);
export const prevTutorialStep = (step: number) => clampTutorialStep(step - 1);
export const isLastTutorialStep = (step: number) => clampTutorialStep(step) === TUTORIAL_STEPS.length - 1;
export const shouldShowTutorial = (seen: string | null) => seen !== "1";
