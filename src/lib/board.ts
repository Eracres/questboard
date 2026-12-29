export type ColumnId = "taberna" | "aventura" | "botin";
export type Difficulty = "facil" | "media" | "epica";

export interface QuestComment { id: string; author: string; text: string; at: number }
export interface Quest {
  id: string; title: string; description: string; column: ColumnId;
  xp: number; difficulty: Difficulty; assignee: string; comments: QuestComment[];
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

export function seedBoard(now = Date.now()): BoardState {
  const q = (id: string, title: string, description: string, column: ColumnId, difficulty: Difficulty, assignee: string): Quest =>
    ({ id, title, description, column, difficulty, xp: XP_BY_DIFFICULTY[difficulty], assignee, comments: [] });
  return {
    quests: [
      q("q1", "Derrotar al dragón del despliegue", "Que producción salga a la primera, sin humo.", "aventura", "epica", "sergio"),
      q("q2", "Explorar la mazmorra del backlog", "Ordenar las ideas viejas y rescatar las buenas.", "taberna", "media", "luna"),
      q("q3", "Poción de café para la party", "Sin café no hay aventura que valga.", "botin", "facil", "bruno"),
      q("q4", "Mapa del tesoro: roadmap Q1", "Dibujar el camino del próximo trimestre.", "taberna", "media", "niko"),
      q("q5", "Forjar la espada del diseño", "Nueva identidad visual para el gremio.", "aventura", "media", "luna"),
      q("q6", "Rescatar al cliente en apuros", "Ticket urgente nivel jefe final.", "botin", "epica", "sergio"),
    ],
    activity: [{ id: "a0", text: "🏰 El gremio abrió el tablón de misiones", at: now }],
  };
}

const log = (state: BoardState, text: string, now: number): ActivityItem[] =>
  [{ id: `a${now}-${state.activity.length}`, text, at: now }, ...state.activity].slice(0, 30);

export function addQuest(state: BoardState, input: { title: string; description: string; difficulty: Difficulty; assignee: string }, now = Date.now()): BoardState {
  const title = input.title.trim();
  if (!title) return state;
  const quest: Quest = {
    id: `q${now}`, title, description: input.description.trim(), column: "taberna",
    difficulty: input.difficulty, xp: XP_BY_DIFFICULTY[input.difficulty], assignee: input.assignee, comments: [],
  };
  return { quests: [quest, ...state.quests], activity: log(state, `📜 Nueva misión en la taberna: «${title}»`, now) };
}

export function moveQuest(state: BoardState, questId: string, to: ColumnId, now = Date.now()): BoardState {
  const quest = state.quests.find((x) => x.id === questId);
  if (!quest || quest.column === to) return state;
  const col = COLUMNS.find((c) => c.id === to)!;
  const text = to === "botin"
    ? `🏆 «${quest.title}» completada: +${quest.xp} XP de botín`
    : `${col.emoji} «${quest.title}» pasa a ${col.title}`;
  return {
    quests: state.quests.map((x) => (x.id === questId ? { ...x, column: to } : x)),
    activity: log(state, text, now),
  };
}

export function updateQuest(state: BoardState, questId: string, patch: Partial<Pick<Quest, "title" | "description" | "assignee" | "difficulty">>, now = Date.now()): BoardState {
  return {
    quests: state.quests.map((x) => {
      if (x.id !== questId) return x;
      const next = { ...x, ...patch, title: (patch.title ?? x.title).trim() || x.title };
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

export function parseBoard(raw: string | null): BoardState | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as BoardState;
    if (!Array.isArray(data.quests) || !Array.isArray(data.activity)) return null;
    if (!data.quests.every((q) => q && typeof q.id === "string" && typeof q.title === "string" && COLUMNS.some((c) => c.id === q.column))) return null;
    return data;
  } catch { return null; }
}
