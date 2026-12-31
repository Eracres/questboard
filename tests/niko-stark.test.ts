import test from "node:test";
import assert from "node:assert/strict";
import {
  addNikoStark, addSpecialQuest, exportBoard, guildStats, hasNikoStark,
  importBoard, moveQuest, parseBoard, partyXp, playerAchievements,
  playerStats, questParticipants, seedBoard, serializeBoard,
} from "../src/lib/board.ts";
import { avatarById } from "../src/lib/avatars.ts";

const NOW = Date.parse("2026-12-31T13:12:00+01:00");
const UVAS = "nochevieja-12-uvas-2026";

test("avatar Niko Stark: chibi 32x32 con esmoquin, pajarita y reactor ARC", () => {
  const def = avatarById("niko-stark");
  assert.equal(def.label, "Niko Stark");
  assert.equal(def.rows.length, 32);
  assert.ok(def.rows.every((row) => row.length === 32));
  const joined = def.rows.join("");
  assert.ok(joined.includes("C")); // reactor ARC cian
  assert.ok(joined.includes("F")); // pelo peluche claro
  assert.ok(joined.includes("K")); // esmoquin negro
});

test("actualiza al Niko existente sin duplicarlo y conserva su progreso", () => {
  let state = seedBoard(NOW);
  state = {
    ...state,
    players: state.players.map((p) => p.id === "niko"
      ? { ...p, name: "Niko", role: "Mago de la Mark 50", emoji: "🧙", avatar: "maga" as const }
      : p),
    quests: state.quests.map((q) => q.id === "q4"
      ? { ...q, column: "botin" as const, completedAt: NOW - 1000 }
      : q),
  };
  assert.equal(partyXp(state, "niko"), 120);
  const next = addNikoStark(state, NOW);
  const nikos = next.players.filter((p) => p.name.startsWith("Niko"));
  assert.equal(nikos.length, 1);
  assert.equal(nikos[0].id, "niko");
  assert.equal(nikos[0].name, "Niko Stark");
  assert.equal(nikos[0].avatar, "niko-stark");
  assert.equal(nikos[0].emoji, "🤵");
  assert.equal(partyXp(next, "niko"), 120); // XP conservado
  assert.ok(hasNikoStark(next));
  const again = addNikoStark(next, NOW + 1000);
  assert.equal(again.players.filter((p) => p.name.startsWith("Niko")).length, 1);
  assert.equal(again.quests.filter((q) => q.title === "Las 12 uvas sin atragantarse").length, 1);
});

test("crea a Niko Stark si no estaba en la party", () => {
  const state = seedBoard(NOW);
  const without = { ...state, players: state.players.filter((p) => p.id !== "niko") };
  const next = addNikoStark(without, NOW);
  assert.ok(hasNikoStark(next));
  assert.equal(next.players.length, state.players.length);
});

test("las 12 uvas quedan en equipo Sergio + Niko y dan 120 XP a cada uno", () => {
  let state = seedBoard(NOW);
  state = {
    ...state,
    players: state.players.map((p) => p.id === "niko" ? { ...p, name: "Niko", avatar: "maga" as const } : p),
  };
  state = addSpecialQuest(state, UVAS, NOW); // primero solo Sergio, como en su tablero
  const solo = state.quests.find((q) => q.id === "tpl-nochevieja-12-uvas-2026")!;
  assert.deepEqual(questParticipants(solo), ["sergio"]);
  const next = addNikoStark(state, NOW + 1000);
  const uvas = next.quests.find((q) => q.id === "tpl-nochevieja-12-uvas-2026")!;
  assert.deepEqual(questParticipants(uvas), ["sergio", "niko"]);
  const done = moveQuest(next, uvas.id, "botin", NOW + 2000);
  assert.equal(partyXp(done, "sergio"), 120);
  assert.equal(partyXp(done, "niko"), 120);
  assert.equal(playerStats(done, "niko")!.completed, 1);
  assert.equal(playerAchievements(done, "niko").find((a) => a.id === "primer-botin")!.unlocked, true);
  assert.equal(playerAchievements(done, "sergio").find((a) => a.id === "primer-botin")!.unlocked, true);
  assert.equal(guildStats(done, NOW + 2000).totalXp, 240);
  assert.ok(done.activity.some((a) => a.text.includes("en equipo") && a.text.includes("para cada uno")));
});

test("equipo y avatar sobreviven a guardado, export e import", () => {
  const state = addNikoStark(seedBoard(NOW), NOW);
  const loaded = parseBoard(serializeBoard(state))!;
  assert.ok(hasNikoStark(loaded));
  assert.deepEqual(
    questParticipants(loaded.quests.find((q) => q.id === "tpl-nochevieja-12-uvas-2026")!),
    ["sergio", "niko"],
  );
  const exported = exportBoard(state, NOW);
  assert.equal(JSON.parse(exported).version, 7);
  const imported = importBoard(exported, NOW + 1000)!;
  assert.ok(hasNikoStark(imported));
  assert.deepEqual(
    questParticipants(imported.quests.find((q) => q.id === "tpl-nochevieja-12-uvas-2026")!),
    ["sergio", "niko"],
  );
});
