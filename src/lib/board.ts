export type ColumnId = "taberna" | "aventura" | "botin";
export type Difficulty = "facil" | "media" | "epica";
export type QuestTag = "combate" | "exploracion" | "diplomacia" | "artesania" | "magia" | "suministros";
export type Priority = "baja" | "normal" | "alta" | "urgente";

export interface QuestComment { id: string; author: string; text: string; at: number }
export interface Quest {
  id: string; title: string; description: string; column: ColumnId;
  xp: number; difficulty: Difficulty; assignee: string; comments: QuestComment[];
  tag: QuestTag; priority: Priority; dueDate: string | null; completedAt: number | null;
}
export interface Adventurer { id: string; name: string; role: string; emoji: string }
export interface ActivityItem { id: string; text: string; at: number }
export interface BoardState { quests: Quest[]; activity: ActivityItem[] }

export const COLUMNS: { id: ColumnId; title: string; emoji: string; hint: string }[] = [
  { id: "taberna", title: "Taberna", emoji: "🍺", hint: "Misiones esperando héroe" },
  { id: "aventura", title: "En aventura", emoji: "⚔️", hint: "La party está en ello" },
  { id: "botin", title: "Botín conseguido", emoji: "🏆", hint: "Misiones completadas" },
];

export const PARTY: Adventurer[] = [
  { id: "sergio", name: "Sergio", role: "Paladín del código", emoji: "🛡️" },
  { id: "niko", name: "Niko", role: "Mago de la Mark 50", emoji: "🧙" },
  { id: "luna", name: "Luna", role: "Pícara sigilosa", emoji: "🌙" },
  { id: "bruno", name: "Bruno", role: "Bárbaro amable", emoji: "🪓" },
];

export const XP_BY_DIFFICULTY: Record<Difficulty, number> = { facil: 50, media: 120, epica: 300 };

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

export function seedBoard(now = Date.now()): BoardState {
  const today = todayKey(now);
  const q = (id: string, title: string, description: string, column: ColumnId, difficulty: Difficulty,
    assignee: string, tag: QuestTag, priority: Priority, dueInDays: number | null, doneDaysAgo?: number): Quest => ({
    id, title, description, column, difficulty, xp: XP_BY_DIFFICULTY[difficulty], assignee, comments: [],
    tag, priority, dueDate: dueInDays === null ? null : addDaysKey(today, dueInDays),
    completedAt: column === "botin" ? now - (doneDaysAgo ?? 0) * 86_400_000 : null,
  });
  return {
    quests: [
      q("q1", "Derrotar al dragón del despliegue", "Que producción salga a la primera, sin humo.", "aventura", "epica", "sergio", "combate", "urgente", 1),
      q("q2", "Explorar la mazmorra del backlog", "Ordenar las ideas viejas y rescatar las buenas.", "taberna", "media", "luna", "exploracion", "normal", 5),
      q("q3", "Poción de café para la party", "Sin café no hay aventura que valga.", "botin", "facil", "bruno", "suministros", "normal", null, 1),
      q("q4", "Mapa del tesoro: roadmap Q1", "Dibujar el camino del próximo trimestre.", "taberna", "media", "niko", "exploracion", "alta", 3),
      q("q5", "Forjar la espada del diseño", "Nueva identidad visual para el gremio.", "aventura", "media", "luna", "artesania", "alta", 2),
      q("q6", "Rescatar al cliente en apuros", "Ticket urgente nivel jefe final.", "botin", "epica", "sergio", "diplomacia", "urgente", null, 0),
      q("q7", "Hechizo de automatización", "Que los informes se generen solos cada lunes.", "taberna", "epica", "niko", "magia", "normal", 7),
      q("q8", "Negociar con el gremio de diseño", "Acordar la paleta antes del viernes.", "aventura", "facil", "bruno", "diplomacia", "baja", -1),
    ],
    activity: [{ id: "a0", text: "🏰 El gremio abrió el tablón de misiones", at: now }],
  };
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
  return { quests: [quest, ...state.quests], activity: log(state, `📜 Nueva misión en la taberna: «${title}»`, now) };
}

export function moveQuest(state: BoardState, questId: string, to: ColumnId, now = Date.now()): BoardState {
  const quest = state.quests.find((x) => x.id === questId);
  if (!quest || quest.column === to) return state;
  const col = COLUMNS.find((c) => c.id === to)!;
  const before = new Set(unlockedAchievements(state).filter((a) => a.unlocked).map((a) => a.id));
  const next: BoardState = {
    quests: state.quests.map((x) => (x.id === questId
      ? { ...x, column: to, completedAt: to === "botin" ? now : null } : x)),
    activity: state.activity,
  };
  const text = to === "botin"
    ? `🏆 «${quest.title}» completada: +${quest.xp} XP de botín`
    : `${col.emoji} «${quest.title}» pasa a ${col.title}`;
  let activity = log(state, text, now);
  for (const a of unlockedAchievements(next)) {
    if (a.unlocked && !before.has(a.id)) {
      activity = [{ id: `a${now}-logro-${a.id}`, text: `🎖️ Logro desbloqueado: ${a.emoji} ${a.name}`, at: now }, ...activity].slice(0, 40);
    }
  }
  return { ...next, activity };
}

export function updateQuest(state: BoardState, questId: string,
  patch: Partial<Pick<Quest, "title" | "description" | "assignee" | "difficulty" | "tag" | "priority" | "dueDate">>,
  now = Date.now()): BoardState {
  return {
    quests: state.quests.map((x) => {
      if (x.id !== questId) return x;
      const next = { ...x, ...patch, title: (patch.title ?? x.title).trim() || x.title, dueDate: patch.dueDate === undefined ? x.dueDate : patch.dueDate || null };
      if (patch.difficulty) next.xp = XP_BY_DIFFICULTY[patch.difficulty];
      return next;
    }),
    activity: log(state, `✏️ Misión actualizada`, now),
  };
}

export function deleteQuest(state: BoardState, questId: string, now = Date.now()): BoardState {
  const quest = state.quests.find((x) => x.id === questId);
  if (!quest) return state;
  return { quests: state.quests.filter((x) => x.id !== questId), activity: log(state, `🗑️ Misión retirada: «${quest.title}»`, now) };
}

export function addComment(state: BoardState, questId: string, author: string, text: string, now = Date.now()): BoardState {
  const clean = text.trim();
  if (!clean) return state;
  return {
    quests: state.quests.map((x) => x.id === questId
      ? { ...x, comments: [...x.comments, { id: `c${now}`, author, text: clean, at: now }] } : x),
    activity: log(state, `💬 ${author} comentó en una misión`, now),
  };
}

export function partyXp(state: BoardState, adventurerId: string): number {
  return state.quests.filter((q) => q.column === "botin" && q.assignee === adventurerId)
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
    if (filters.assignee && q.assignee !== filters.assignee) return false;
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
    totalXp: completed.reduce((s, q) => s + q.xp, 0),
    overdue: state.quests.filter((q) => isOverdue(q, today)).length,
    dueSoon: state.quests.filter((q) => ["hoy", "pronto"].includes(dueStatus(q, today) ?? "")).length,
    byColumn,
    ranking: PARTY.map((adventurer) => {
      const xp = partyXp(state, adventurer.id);
      return { adventurer, xp, level: levelFromXp(xp), completed: completed.filter((q) => q.assignee === adventurer.id).length };
    }).sort((a, b) => b.xp - a.xp || b.completed - a.completed),
    streakDays: completionStreak(state, now),
    completedLast7Days: completed.filter((q) => q.completedAt && now - q.completedAt < 7 * 86_400_000).length,
  };
}

export interface Achievement { id: string; name: string; emoji: string; hint: string; unlocked: boolean }
export function unlockedAchievements(state: BoardState, now = Date.now()): Achievement[] {
  const stats = guildStats(state, now);
  const epicDone = state.quests.some((q) => q.column === "botin" && q.difficulty === "epica");
  const allPartyScored = stats.ranking.every((r) => r.completed > 0);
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
  return JSON.stringify({ app: "questboard", version: 2, exportedAt: new Date(now).toISOString(), state }, null, 2);
}

function normalizeQuest(raw: unknown): Quest | null {
  if (!raw || typeof raw !== "object") return null;
  const q = raw as Partial<Quest>;
  if (typeof q.id !== "string" || typeof q.title !== "string" || !q.title.trim()) return null;
  if (!COLUMNS.some((c) => c.id === q.column)) return null;
  const difficulty: Difficulty = q.difficulty === "facil" || q.difficulty === "epica" ? q.difficulty : "media";
  return {
    id: q.id, title: q.title, description: typeof q.description === "string" ? q.description : "",
    column: q.column as ColumnId, difficulty,
    xp: typeof q.xp === "number" && q.xp > 0 ? q.xp : XP_BY_DIFFICULTY[difficulty],
    assignee: typeof q.assignee === "string" && PARTY.some((a) => a.id === q.assignee) ? q.assignee : PARTY[0].id,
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
    const data = JSON.parse(raw) as BoardState;
    if (!Array.isArray(data.quests) || !Array.isArray(data.activity)) return null;
    const quests = data.quests.map(normalizeQuest);
    if (quests.some((q) => q === null)) return null;
    return {
      quests: quests as Quest[],
      activity: data.activity.filter((a) => a && typeof a.text === "string")
        .map((a, i) => ({ id: typeof a.id === "string" ? a.id : `a${i}`, text: a.text, at: typeof a.at === "number" ? a.at : 0 })),
    };
  } catch { return null; }
}

export function importBoard(raw: string): BoardState | null {
  try {
    const data = JSON.parse(raw) as { app?: string; state?: unknown };
    const inner = data && typeof data === "object" && "state" in data ? data.state : data;
    return parseBoard(JSON.stringify(inner));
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
