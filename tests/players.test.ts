import test from "node:test";
import assert from "node:assert/strict";
import {
  addPlayer, addQuest, clampTutorialStep, deletePlayer, exportBoard, importBoard,
  isLastTutorialStep, moveQuest, nextTutorialStep, normalizePlayers, parseBoard,
  playerAchievements, playerStats, prevTutorialStep, seedBoard, shouldShowTutorial,
  TUTORIAL_STEPS, updatePlayer,
} from "../src/lib/board.ts";

const NOW = new Date("2026-12-30T12:00:00").getTime();

test("party demo migra con colores y estado antiguo sin players", () => {
  const state = seedBoard(NOW);
  assert.equal(state.players.length, 4);
  assert.ok(state.players.every((p) => /^#[0-9a-f]{6}$/i.test(p.color)));
  const legacy = JSON.stringify({ quests: state.quests, activity: state.activity });
  const parsed = parseBoard(legacy);
  assert.equal(parsed?.players.length, 4);
  assert.equal(parsed?.quests.length, state.quests.length);
});

test("crear, editar y retirar jugadores reasigna misiones", () => {
  let state = seedBoard(NOW);
  state = addPlayer(state, { name: "Alex", role: "Arquero", emoji: "🏹", color: "#fb7185" }, NOW + 1);
  const alex = state.players.find((p) => p.name === "Alex")!;
  assert.equal(alex.role, "Arquero");
  state = addQuest(state, { title: "Misión de Alex", description: "", difficulty: "media", assignee: alex.id }, NOW + 2);
  state = updatePlayer(state, alex.id, { name: "Alexandra", role: "Arquera legendaria", emoji: "🎯", color: "nope" }, NOW + 3);
  const edited = state.players.find((p) => p.id === alex.id)!;
  assert.equal(edited.name, "Alexandra");
  assert.equal(edited.color, "#fb7185"); // color inválido conserva el anterior
  state = deletePlayer(state, alex.id, NOW + 4);
  assert.ok(!state.players.some((p) => p.id === alex.id));
  assert.ok(state.quests.every((q) => state.players.some((p) => p.id === q.assignee)));
  assert.ok(state.activity[0].text.includes("deja la party"));
});

test("nunca se retira el último jugador y nombre vacío no crea", () => {
  let state = seedBoard(NOW);
  assert.equal(addPlayer(state, { name: "   " }, NOW).players.length, 4);
  for (const p of [...state.players].slice(1)) state = deletePlayer(state, p.id, NOW);
  assert.equal(state.players.length, 1);
  assert.equal(deletePlayer(state, state.players[0].id, NOW).players.length, 1);
});

test("normalizePlayers descarta duplicados e inválidos", () => {
  const players = normalizePlayers([
    { id: "a", name: "Ana", role: "Maga", emoji: "🧙", color: "#123456" },
    { id: "a", name: "Duplicada" },
    { id: "", name: "Sin id" },
    { id: "b", name: "" },
    "basura",
  ]);
  assert.equal(players.length, 1);
  assert.equal(players[0].name, "Ana");
  assert.equal(normalizePlayers("nope").length, 4);
  assert.equal(normalizePlayers([]).length, 4);
});

test("perfil de jugador: XP, nivel, progreso y clase favorita", () => {
  const state = moveQuest(seedBoard(NOW), "q6", "botin", NOW);
  const sergio = playerStats(state, "sergio", NOW)!;
  assert.equal(sergio.completed, 1);
  assert.equal(sergio.xp, 300);
  assert.equal(sergio.level, 2);
  assert.ok(sergio.levelProgress > 0 && sergio.levelProgress <= 100);
  assert.equal(sergio.favoriteTag, "diplomacia");
  assert.equal(playerStats(state, "nadie", NOW), null);
});

test("catálogo de hitos por jugador con progreso", () => {
  const state = moveQuest(seedBoard(NOW), "q6", "botin", NOW);
  const hitos = playerAchievements(state, "sergio", NOW);
  assert.equal(hitos.length, 12);
  const primer = hitos.find((h) => h.id === "primer-botin")!;
  assert.equal(primer.unlocked, true);
  assert.equal(primer.progressLabel, "1/1");
  const leyenda = hitos.find((h) => h.id === "leyenda-personal")!;
  assert.equal(leyenda.unlocked, false);
  assert.equal(leyenda.progress, 1);
  assert.equal(leyenda.target, 10);
  assert.deepEqual(playerAchievements(state, "nadie", NOW), []);
});

test("completar misión registra hito personal en la crónica", () => {
  let state = seedBoard(NOW);
  // Tablero a cero: completar la primera misión de Luna desbloquea Primer botín
  state = moveQuest(state, "q5", "botin", NOW + 10);
  assert.ok(state.activity.some((a) => a.text.includes("Luna") && a.text.includes("Primer botín")));
});

test("tutorial: pasos, navegación acotada y primera visita", () => {
  assert.ok(TUTORIAL_STEPS.length >= 5);
  assert.equal(clampTutorialStep(-3), 0);
  assert.equal(clampTutorialStep(999), TUTORIAL_STEPS.length - 1);
  assert.equal(nextTutorialStep(0), 1);
  assert.equal(prevTutorialStep(0), 0);
  assert.equal(isLastTutorialStep(TUTORIAL_STEPS.length - 1), true);
  assert.equal(isLastTutorialStep(0), false);
  assert.equal(shouldShowTutorial(null), true);
  assert.equal(shouldShowTutorial("1"), false);
});

test("export v6 e import de v2/v3 conservan jugadores", () => {
  let state = seedBoard(NOW);
  state = addPlayer(state, { name: "Alex", role: "Bardo", emoji: "🎵", color: "#facc15" }, NOW + 1);
  const exported = exportBoard(state, NOW);
  assert.equal(JSON.parse(exported).version, 7);
  const imported = importBoard(exported)!;
  assert.equal(imported.players.length, 5);
  assert.ok(imported.players.some((p) => p.name === "Alex"));
  const v2 = JSON.stringify({ app: "questboard", version: 2, state: { quests: state.quests, activity: state.activity } });
  assert.equal(importBoard(v2)?.players.length, 4);
});
