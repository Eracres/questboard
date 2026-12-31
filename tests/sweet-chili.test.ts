import test from "node:test";
import assert from "node:assert/strict";
import {
  addNikoStark, addPlayer, addSweetChiliToUvas, exportBoard, findUvasQuest,
  guildStats, hasSweetChili, importBoard, moveQuest, parseBoard, partyXp,
  playerAchievements, playerStats, questParticipants, seedBoard, serializeBoard,
  sweetChiliInUvasTeam,
} from "../src/lib/board.ts";

const NOW = Date.parse("2026-12-31T19:51:00+01:00");

test("crea a Sweet_chili Asesino si no está en el tablero y la mete en las uvas con Sergio y Niko", () => {
  const state = addNikoStark(seedBoard(NOW), NOW); // uvas en equipo Sergio + Niko
  assert.equal(hasSweetChili(state), false);
  const next = addSweetChiliToUvas(state, NOW + 1000);
  const sweets = next.players.filter((p) => p.name === "Sweet_chili");
  assert.equal(sweets.length, 1);
  assert.equal(sweets[0].role, "Asesino");
  assert.equal(sweets[0].avatar, "asesino");
  assert.equal(sweets[0].emoji, "🥷");
  assert.ok(sweetChiliInUvasTeam(next));
  assert.deepEqual(questParticipants(findUvasQuest(next)!), ["sergio", "niko", sweets[0].id]);
  // Sin duplicados al pulsar otra vez.
  const again = addSweetChiliToUvas(next, NOW + 2000);
  assert.equal(again.players.filter((p) => p.name === "Sweet_chili").length, 1);
  assert.equal(again.quests.filter((q) => q.title === "Las 12 uvas sin atragantarse").length, 1);
  assert.deepEqual(questParticipants(findUvasQuest(again)!), ["sergio", "niko", sweets[0].id]);
});

test("si Sweet_chili ya existe en el tablero compartido, conserva perfil, XP e hitos", () => {
  let state = addNikoStark(seedBoard(NOW), NOW);
  state = addPlayer(state, { name: "Sweet_chili", role: "Asesino", emoji: "🥷", avatar: "asesino" }, NOW);
  const sweet = state.players.find((p) => p.name === "Sweet_chili")!;
  // Progreso previo suyo: una misión completada asignada a ella.
  state = {
    ...state,
    quests: state.quests.map((q) => q.id === "q2"
      ? { ...q, assignee: sweet.id, column: "botin" as const, completedAt: NOW - 1000 }
      : q),
  };
  const xpBefore = partyXp(state, sweet.id);
  assert.ok(xpBefore > 0);
  const next = addSweetChiliToUvas(state, NOW + 1000);
  const after = next.players.find((p) => p.name === "Sweet_chili")!;
  assert.equal(after.id, sweet.id);
  assert.equal(partyXp(next, sweet.id), xpBefore); // nada reseteado
  assert.deepEqual(questParticipants(findUvasQuest(next)!), ["sergio", "niko", sweet.id]);
});

test("al completar las uvas, +120 XP para Sergio, Niko y Sweet_chili con hitos para cada uno", () => {
  const state = addSweetChiliToUvas(addNikoStark(seedBoard(NOW), NOW), NOW + 1000);
  const sweet = state.players.find((p) => p.name === "Sweet_chili")!;
  const done = moveQuest(state, findUvasQuest(state)!.id, "botin", NOW + 2000);
  for (const id of ["sergio", "niko", sweet.id]) {
    assert.equal(partyXp(done, id), 120, id);
    assert.equal(playerStats(done, id)!.completed, 1, id);
    assert.equal(playerAchievements(done, id).find((a) => a.id === "primer-botin")!.unlocked, true, id);
  }
  assert.equal(guildStats(done, NOW + 2000).totalXp, 360);
  assert.ok(done.activity.some((a) => a.text.includes("Sweet_chili") && a.text.includes("para cada uno")));
});

test("añadir a Niko Stark después no expulsa a Sweet_chili del equipo", () => {
  const state = addSweetChiliToUvas(seedBoard(NOW), NOW);
  const sweet = state.players.find((p) => p.name === "Sweet_chili")!;
  const next = addNikoStark(state, NOW + 1000);
  assert.deepEqual(questParticipants(findUvasQuest(next)!), ["sergio", "niko", sweet.id]);
});

test("equipo de tres sobrevive a guardado, export e import (sincronización compartida)", () => {
  const state = addSweetChiliToUvas(addNikoStark(seedBoard(NOW), NOW), NOW + 1000);
  const sweet = state.players.find((p) => p.name === "Sweet_chili")!;
  const loaded = parseBoard(serializeBoard(state))!;
  assert.ok(sweetChiliInUvasTeam(loaded));
  assert.deepEqual(questParticipants(findUvasQuest(loaded)!), ["sergio", "niko", sweet.id]);
  const imported = importBoard(exportBoard(state, NOW), NOW + 1000)!;
  assert.ok(sweetChiliInUvasTeam(imported));
  assert.deepEqual(questParticipants(findUvasQuest(imported)!), ["sergio", "niko", sweet.id]);
});
