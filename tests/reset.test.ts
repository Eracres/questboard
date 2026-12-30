import { test } from "node:test";
import assert from "node:assert/strict";
import {
  addComment, addPlayer, guildStats, hasStartedProgress, loadBoard, looksLikeLegacyDemo,
  moveQuest, playerAchievements, resetBoard, saveBoard, seedBoard, unlockedAchievements,
} from "../src/lib/board.ts";

const NOW = new Date("2026-12-30T12:00:00").getTime();

test("visita nueva: 0 XP, nivel inicial, hitos y logros bloqueados", () => {
  const s = seedBoard(NOW);
  const stats = guildStats(s, NOW);
  assert.equal(stats.totalXp, 0);
  assert.equal(stats.completed, 0);
  assert.ok(stats.ranking.every((r) => r.xp === 0 && r.level === 1));
  assert.ok(playerAchievements(s, "sergio", NOW).every((a) => !a.unlocked));
  assert.ok(unlockedAchievements(s, NOW).filter((a) => a.unlocked).every((a) => a.id === "sin-vencidas"));
  assert.equal(hasStartedProgress(s), false);
  assert.equal(s.activity.length, 1);
});

test("resetBoard vuelve a cero conservando party y avatares personalizados", () => {
  let s = seedBoard(NOW);
  s = addPlayer(s, { name: "Alex", role: "Bardo", emoji: "🎵", color: "#facc15", avatar: "barda" }, NOW + 1);
  s = moveQuest(s, "q1", "botin", NOW + 2);
  s = addComment(s, "q2", "Sergio", "en marcha", NOW + 3);
  assert.equal(hasStartedProgress(s), true);
  const r = resetBoard(s, NOW + 4);
  assert.equal(r.players.length, 5);
  assert.equal(r.players.find((p) => p.name === "Alex")?.avatar, "barda");
  assert.ok(r.quests.every((q) => q.column === "taberna" && !q.completedAt && q.comments.length === 0));
  assert.ok(r.quests.every((q) => r.players.some((p) => p.id === q.assignee)));
  assert.equal(guildStats(r, NOW).totalXp, 0);
  assert.equal(r.activity.length, 1);
  assert.match(r.activity[0].text, /reiniciado/);
});

test("progreso se guarda y se recarga desde storage (persistencia)", () => {
  const mem = new Map<string, string>();
  const storage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => { mem.set(k, v); } };
  let s = seedBoard(NOW);
  s = moveQuest(s, "q1", "aventura", NOW + 1);
  s = moveQuest(s, "q3", "botin", NOW + 2);
  assert.equal(saveBoard(storage, "k", s), true);
  const loaded = loadBoard(storage, "k")!;
  assert.equal(loaded.quests.find((q) => q.id === "q1")?.column, "aventura");
  assert.equal(loaded.quests.find((q) => q.id === "q3")?.column, "botin");
  assert.ok(loaded.quests.find((q) => q.id === "q3")?.completedAt);
  assert.equal(guildStats(loaded, NOW).totalXp, 50);
  // tras reset, lo guardado también queda a cero
  saveBoard(storage, "k", resetBoard(loaded, NOW + 3));
  assert.equal(guildStats(loadBoard(storage, "k")!, NOW).totalXp, 0);
  assert.equal(loadBoard(storage, "ausente"), null);
});

test("demo antigua detectada sin borrar datos del usuario", () => {
  let legacy = seedBoard(NOW);
  legacy = moveQuest(legacy, "q1", "aventura", NOW + 1);
  legacy = moveQuest(legacy, "q3", "botin", NOW + 2);
  assert.equal(looksLikeLegacyDemo(legacy), true);
  assert.equal(looksLikeLegacyDemo(seedBoard(NOW)), false);
  const propio = { ...legacy, quests: [...legacy.quests, { ...legacy.quests[0], id: "mia", title: "Mi misión" }] };
  assert.equal(looksLikeLegacyDemo(propio), false);
});
