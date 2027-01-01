import { test } from "node:test";
import assert from "node:assert/strict";
import {
  addBotinDeReyes, addPlayer, addSpecialQuest, exportBoard, findReyesQuest, findUvasQuest,
  hasSpecialQuest, importBoard, moveQuest, parseBoard, partyXp, playerAchievements,
  questParticipants, reyesTeamReady, seedBoard, serializeBoard, SPECIAL_QUEST_TEMPLATES,
} from "../src/lib/board.ts";

const NOW = new Date("2027-01-01T13:51:00").getTime();

test("la plantilla Botín de Reyes vale +150 XP y vence el 6 ene 2027", () => {
  const template = SPECIAL_QUEST_TEMPLATES.find((t) => t.id === "reyes-botin-2027");
  assert.ok(template);
  assert.equal(template.title, "Botín de Reyes");
  assert.equal(template.xp, 150);
  assert.equal(template.dueDate, "2027-01-06");
  assert.match(template.description, /5 de enero/);
  assert.match(template.description, /camellos/);
});

test("añade el Botín en equipo Sergio + Niko Stark + Sweet_chili creando el perfil que falta", () => {
  // Tablero de Sergio tras Nochevieja: uvas en equipo y progreso real.
  let saved = seedBoard(NOW);
  saved = addSpecialQuest(saved, "nochevieja-12-uvas-2026", NOW);
  saved = moveQuest(saved, "q3", "botin", NOW);
  const xpBefore = partyXp(saved, "bruno");
  assert.equal(saved.players.some((p) => p.name === "Sweet_chili"), false);

  const next = addBotinDeReyes(saved, NOW);
  const reyes = findReyesQuest(next);
  assert.ok(reyes);
  assert.equal(reyes.column, "taberna");
  assert.equal(reyes.xp, 150);
  assert.equal(reyes.dueDate, "2027-01-06");
  const names = questParticipants(reyes).map((id) => next.players.find((p) => p.id === id)?.name);
  assert.deepEqual(names, ["Sergio", "Niko Stark", "Sweet_chili"]);
  const sweet = next.players.find((p) => p.name === "Sweet_chili")!;
  assert.equal(sweet.role, "Asesino");
  assert.equal(sweet.avatar, "asesino");
  assert.equal(reyesTeamReady(next), true);
  // Progreso y misión de las uvas intactos.
  assert.equal(partyXp(next, "bruno"), xpBefore);
  assert.ok(findUvasQuest(next));

  // Sin duplicados al pulsar otra vez, y sobrevive al guardado.
  const again = addBotinDeReyes(next, NOW + 1000);
  assert.equal(again, next);
  assert.equal(again.quests.filter((q) => q.title === "Botín de Reyes").length, 1);
  assert.equal(again.players.filter((p) => p.name === "Sweet_chili").length, 1);
  const reloaded = parseBoard(serializeBoard(next));
  assert.ok(reloaded);
  assert.equal(reyesTeamReady(reloaded), true);
});

test("si los tres perfiles ya existen en el compartido, los conserva con su XP", () => {
  let state = seedBoard(NOW);
  state = addPlayer(state, { name: "Sweet_chili", role: "Asesino", emoji: "🥷", avatar: "asesino" }, NOW);
  const sweet = state.players.find((p) => p.name === "Sweet_chili")!;
  state.quests[0] = { ...state.quests[0], assignee: sweet.id, column: "botin", completedAt: NOW };
  const xpBefore = partyXp(state, sweet.id);
  assert.ok(xpBefore > 0);

  const next = addBotinDeReyes(state, NOW + 1);
  const after = next.players.find((p) => p.name === "Sweet_chili")!;
  assert.equal(after.id, sweet.id);
  assert.equal(partyXp(next, sweet.id), xpBefore);
  assert.equal(next.players.length, state.players.length);
  assert.equal(reyesTeamReady(next), true);
});

test("si la misión ya existía a mano, completa el equipo sin duplicarla ni moverla", () => {
  const state = seedBoard(NOW);
  state.quests[0] = { ...state.quests[0], title: "  botín   de reyes ", column: "aventura" };
  const next = addBotinDeReyes(state, NOW);
  const reyes = findReyesQuest(next)!;
  assert.equal(next.quests.filter((q) => q.title.toLowerCase().includes("botín")).length, 1);
  assert.equal(reyes.column, "aventura");
  assert.equal(reyes.xp, 150);
  assert.equal(questParticipants(reyes).length, 3);
});

test("al completar el Botín, +150 XP e hito para Sergio, Niko y Sweet_chili", () => {
  const withQuest = addBotinDeReyes(seedBoard(NOW), NOW);
  const reyes = findReyesQuest(withQuest)!;
  const done = moveQuest(withQuest, reyes.id, "botin", NOW + 5 * 86_400_000);
  for (const id of questParticipants(reyes)) {
    assert.equal(partyXp(done, id), 150);
    assert.equal(playerAchievements(done, id).find((a) => a.id === "primer-botin")?.unlocked, true);
  }
  assert.ok(done.activity.some((a) => a.text.includes("Botín de Reyes") && a.text.includes("para cada uno")));
  // Export/import conserva el equipo de tres (sincronización compartida usa el mismo estado).
  const imported = importBoard(exportBoard(done, NOW), NOW);
  assert.ok(imported);
  assert.equal(reyesTeamReady(imported), true);
  assert.equal(hasSpecialQuest(imported, "reyes-botin-2027"), true);
});
