import { test } from "node:test";
import assert from "node:assert/strict";
import {
  addQuest, boardSummary, completionStreak, dueStatus, exportBoard, filterQuests, guildStats,
  importBoard, isOverdue, moveQuest, parseBoard, seedBoard, sortQuests, todayKey,
  unlockedAchievements, updateQuest,
} from "../src/lib/board.ts";

const NOW = new Date("2026-12-29T12:00:00").getTime();
const TODAY = todayKey(NOW);

test("seed limpio trae clases, prioridades y fechas futuras, sin vencidas ni botín", () => {
  const s = seedBoard(NOW);
  assert.ok(s.quests.every((q) => q.tag && q.priority && q.column === "taberna" && !q.completedAt));
  assert.equal(s.quests.filter((q) => isOverdue(q, TODAY)).length, 0);
});

test("dueStatus distingue vencida, hoy, pronto y botín", () => {
  const s = seedBoard(NOW);
  const by = (id: string) => s.quests.find((q) => q.id === id)!;
  assert.equal(dueStatus(by("q8"), TODAY), "ok");
  assert.equal(dueStatus(updateQuest(s, "q8", { dueDate: "2026-12-28" }, NOW).quests.find((q) => q.id === "q8")!, TODAY), "vencida");
  assert.equal(dueStatus(by("q3"), TODAY), "pronto");
  assert.equal(dueStatus(moveQuest(s, "q6", "botin", NOW).quests.find((q) => q.id === "q6")!, TODAY), null);
  const hoy = updateQuest(s, "q2", { dueDate: TODAY }, NOW);
  assert.equal(dueStatus(hoy.quests.find((q) => q.id === "q2")!, TODAY), "hoy");
});

test("addQuest y updateQuest guardan clase, prioridad, fecha y asignado", () => {
  let s = addQuest(seedBoard(NOW), {
    title: "Domar al hipogrifo", description: "", difficulty: "media", assignee: "luna",
    tag: "magia", priority: "urgente", dueDate: "2027-01-05",
  }, NOW);
  const q = s.quests[0];
  assert.deepEqual([q.tag, q.priority, q.dueDate, q.assignee], ["magia", "urgente", "2027-01-05", "luna"]);
  s = updateQuest(s, q.id, { priority: "baja", dueDate: null, assignee: "bruno" }, NOW + 1);
  const u = s.quests.find((x) => x.id === q.id)!;
  assert.deepEqual([u.priority, u.dueDate, u.assignee], ["baja", null, "bruno"]);
});

test("filterQuests busca y filtra por aventurero, clase, dificultad y vencidas", () => {
  const s = seedBoard(NOW);
  assert.ok(filterQuests(s.quests, { query: "dragón" }, TODAY).some((q) => q.id === "q1"));
  assert.ok(filterQuests(s.quests, { assignee: "luna" }, TODAY).every((q) => q.assignee === "luna"));
  assert.ok(filterQuests(s.quests, { tag: "exploracion" }, TODAY).every((q) => q.tag === "exploracion"));
  assert.ok(filterQuests(s.quests, { difficulty: "epica" }, TODAY).every((q) => q.difficulty === "epica"));
  assert.deepEqual(filterQuests(s.quests, { onlyOverdue: true }, TODAY), []);
});

test("sortQuests pone urgentes y fechas cercanas primero", () => {
  const sorted = sortQuests(seedBoard(NOW).quests.filter((q) => q.column !== "botin"));
  assert.equal(sorted[0].priority, "urgente");
});

test("guildStats: columnas, XP, ranking, vencidas y racha", () => {
  const stats = guildStats(seedBoard(NOW), NOW);
  assert.equal(stats.byColumn.botin, 0);
  assert.equal(stats.byColumn.taberna, stats.total);
  assert.equal(stats.totalXp, 0);
  assert.equal(stats.overdue, 0);
  assert.equal(stats.streakDays, 0);
  assert.equal(completionStreak(seedBoard(NOW), NOW + 5 * 86_400_000), 0);
});

test("logros se desbloquean y moveQuest los registra en la crónica", () => {
  const s = seedBoard(NOW);
  assert.deepEqual(unlockedAchievements(s, NOW).filter((a) => a.unlocked && a.id !== "sin-vencidas"), []);
  const unlocked = unlockedAchievements(moveQuest(s, "q6", "botin", NOW), NOW).filter((a) => a.unlocked).map((a) => a.id);
  assert.ok(unlocked.includes("primera-sangre"));
  assert.ok(unlocked.includes("matadragones"));
  const moved = moveQuest(s, "q1", "botin", NOW + 1000);
  assert.ok(moved.quests.find((q) => q.id === "q1")?.completedAt);
  assert.ok(moved.activity.some((a) => /Logro desbloqueado/.test(a.text)));
  const back = moveQuest(moved, "q1", "aventura", NOW + 2000);
  assert.equal(back.quests.find((q) => q.id === "q1")?.completedAt, null);
});

test("export/import hace roundtrip y rechaza basura", () => {
  const s = seedBoard(NOW);
  const imported = importBoard(exportBoard(s, NOW));
  assert.equal(imported?.quests.length, s.quests.length);
  assert.equal(imported?.quests[0].tag, s.quests[0].tag);
  assert.equal(importBoard("{nope"), null);
  assert.equal(importBoard(JSON.stringify({ app: "questboard", state: { quests: "x" } })), null);
});

test("parseBoard migra estado antiguo v1 sin campos nuevos", () => {
  const old = JSON.stringify({
    quests: [{ id: "q1", title: "Vieja misión", description: "", column: "taberna", xp: 120, difficulty: "media", assignee: "niko", comments: [] }],
    activity: [],
  });
  const parsed = parseBoard(old);
  assert.equal(parsed?.quests[0].tag, "exploracion");
  assert.equal(parsed?.quests[0].priority, "normal");
  assert.equal(parsed?.quests[0].dueDate, null);
});

test("boardSummary resume el gremio para compartir", () => {
  const text = boardSummary(seedBoard(NOW), NOW);
  assert.match(text, /QuestBoard/);
  assert.match(text, /XP total: 0/);
  assert.match(text, /Sin misiones vencidas/);
  assert.match(text, /Ranking/);
});
