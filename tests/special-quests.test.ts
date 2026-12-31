import { test } from "node:test";
import assert from "node:assert/strict";
import {
  addSpecialQuest, hasSpecialQuest, moveQuest, parseBoard, partyXp, seedBoard,
  serializeBoard, SPECIAL_QUEST_TEMPLATES,
} from "../src/lib/board.ts";

const NOW = new Date("2026-12-31T10:00:00").getTime();
const TEMPLATE_ID = "nochevieja-12-uvas-2026";

test("la plantilla de las 12 uvas vale +120 XP y vence el 31 dic 2026", () => {
  const template = SPECIAL_QUEST_TEMPLATES.find((t) => t.id === TEMPLATE_ID);
  assert.ok(template);
  assert.equal(template.title, "Las 12 uvas sin atragantarse");
  assert.equal(template.difficulty, "media");
  assert.equal(template.dueDate, "2026-12-31");
  assert.match(template.description, /23:59/);
});

test("añade la misión a Taberna asignada a Sergio sin tocar el progreso guardado", () => {
  // Tablero guardado de Sergio: ya completó una misión (progreso real).
  let saved = seedBoard(NOW);
  saved = moveQuest(saved, "q3", "botin", NOW);
  const xpBefore = partyXp(saved, "bruno");
  const questsBefore = saved.quests.length;

  const next = addSpecialQuest(saved, TEMPLATE_ID, NOW);
  const uvas = next.quests.find((q) => q.title === "Las 12 uvas sin atragantarse");
  assert.ok(uvas);
  assert.equal(uvas.column, "taberna");
  assert.equal(uvas.assignee, "sergio");
  assert.equal(uvas.xp, 120);
  assert.equal(uvas.dueDate, "2026-12-31");
  assert.equal(uvas.completedAt, null);
  assert.equal(next.quests.length, questsBefore + 1);
  assert.equal(partyXp(next, "bruno"), xpBefore);
  assert.equal(next.players.length, saved.players.length);
  assert.match(next.activity[0].text, /12 uvas/);

  // Sobrevive al guardado en localStorage (serializar/parsear).
  const reloaded = parseBoard(serializeBoard(next));
  assert.ok(reloaded);
  assert.equal(hasSpecialQuest(reloaded, TEMPLATE_ID), true);
});

test("no duplica la misión si se pulsa otra vez o ya existe por título", () => {
  const once = addSpecialQuest(seedBoard(NOW), TEMPLATE_ID, NOW);
  const twice = addSpecialQuest(once, TEMPLATE_ID, NOW + 1000);
  assert.equal(twice, once);
  assert.equal(twice.quests.filter((q) => q.title.includes("12 uvas")).length, 1);

  // Si Sergio la creó a mano con ese título, tampoco se duplica.
  const manual = seedBoard(NOW);
  manual.quests[0] = { ...manual.quests[0], title: "  las 12 uvas   sin atragantarse " };
  assert.equal(hasSpecialQuest(manual, TEMPLATE_ID), true);
  assert.equal(addSpecialQuest(manual, TEMPLATE_ID, NOW), manual);
});

test("si Sergio no está en la party, se asigna al primer jugador", () => {
  const state = seedBoard(NOW);
  state.players = state.players.filter((p) => p.id !== "sergio");
  const next = addSpecialQuest(state, TEMPLATE_ID, NOW);
  assert.equal(next.quests[0].assignee, state.players[0].id);
});

test("completar las uvas suma 120 XP a Sergio", () => {
  const withQuest = addSpecialQuest(seedBoard(NOW), TEMPLATE_ID, NOW);
  const done = moveQuest(withQuest, withQuest.quests[0].id, "botin", NOW);
  assert.equal(partyXp(done, "sergio"), 120);
});
