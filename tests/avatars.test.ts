import test from "node:test";
import assert from "node:assert/strict";
import {
  addPlayer, defaultAvatarFor, exportBoard, importBoard, isAvatarId,
  normalizePlayers, parseBoard, PIXEL_AVATARS, seedBoard, updatePlayer,
} from "../src/lib/board.ts";

const NOW = new Date("2026-12-30T12:00:00").getTime();

test("catálogo de avatares 8 bits: 14 personajes 32x32", () => {
  assert.ok(PIXEL_AVATARS.length >= 12);
  const ids = new Set(PIXEL_AVATARS.map((a) => a.id));
  assert.equal(ids.size, PIXEL_AVATARS.length);
  for (const a of PIXEL_AVATARS) {
    assert.equal(a.rows.length, 32, a.id);
    assert.ok(a.rows.every((r) => r.length === 32), a.id);
    assert.ok(a.rows.some((r) => r.includes("A")), `${a.id} recoloreable`);
  }
  for (const id of ["caballero", "maga", "arquera", "picaro", "clerigo", "barbaro", "dragon", "elfa", "enano", "nigromante", "barda", "paladin"]) {
    assert.ok(isAvatarId(id), id);
  }
  assert.equal(isAvatarId("inventado"), false);
});

test("avatar por defecto según clase o emoji", () => {
  assert.equal(defaultAvatarFor("Paladín del código", "🛡️"), "paladin");
  assert.equal(defaultAvatarFor("Mago de la Mark 50", "🧙"), "maga");
  assert.equal(defaultAvatarFor("Pícara sigilosa", "🌙"), "picaro");
  assert.equal(defaultAvatarFor("", "🐉"), "dragon");
  assert.equal(defaultAvatarFor("Arquera", ""), "arquera");
  assert.equal(defaultAvatarFor("Lo que sea", "🧭"), "caballero");
});

test("migración: jugadores antiguos sin avatar reciben uno sin romper el estado", () => {
  const state = seedBoard(NOW);
  const legacy = JSON.stringify({
    quests: state.quests, activity: state.activity,
    players: [
      { id: "sergio", name: "Sergio", role: "Paladín del código", emoji: "🛡️", color: "#f59e0b" },
      { id: "x1", name: "Xana", role: "Nigromante", emoji: "💀", color: "#111111" },
      { id: "x2", name: "Roto", role: "Maga", emoji: "🧙", color: "#222222", avatar: "no-existe" },
    ],
  });
  const parsed = parseBoard(legacy)!;
  assert.equal(parsed.players.find((p) => p.id === "sergio")?.avatar, "paladin");
  assert.equal(parsed.players.find((p) => p.id === "x1")?.avatar, "nigromante");
  assert.equal(parsed.players.find((p) => p.id === "x2")?.avatar, "maga");
  assert.equal(parsed.quests.length, state.quests.length);
  assert.ok(normalizePlayers(undefined).every((p) => isAvatarId(p.avatar)));
});

test("crear y editar jugador conserva el avatar elegido", () => {
  let state = seedBoard(NOW);
  state = addPlayer(state, { name: "Draco", role: "Dragón", emoji: "🐉", color: "#22d3ee", avatar: "dragon" }, NOW + 1);
  const draco = state.players.find((p) => p.name === "Draco")!;
  assert.equal(draco.avatar, "dragon");
  state = addPlayer(state, { name: "Elfa", role: "Elfa arquera", emoji: "🏹", color: "#a78bfa" }, NOW + 2);
  assert.equal(state.players.find((p) => p.name === "Elfa")?.avatar, "arquera");
  state = updatePlayer(state, draco.id, { avatar: "nigromante" }, NOW + 3);
  assert.equal(state.players.find((p) => p.id === draco.id)?.avatar, "nigromante");
  state = updatePlayer(state, draco.id, { name: "Draco II" }, NOW + 4);
  assert.equal(state.players.find((p) => p.id === draco.id)?.avatar, "nigromante");
});

test("export/import conserva avatares e importa exports antiguos", () => {
  const state = addPlayer(seedBoard(NOW),
    { name: "Barda", role: "Barda", emoji: "🎵", color: "#fb7185", avatar: "barda" }, NOW + 1);
  const roundtrip = importBoard(exportBoard(state, NOW + 2))!;
  assert.deepEqual(roundtrip.players.map((p) => p.avatar), state.players.map((p) => p.avatar));
  const legacyExport = JSON.stringify({ app: "questboard", version: 3, state: {
    quests: state.quests, activity: state.activity,
    players: state.players.map(({ avatar: _avatar, ...rest }) => rest),
  } });
  const imported = importBoard(legacyExport)!;
  assert.ok(imported.players.every((p) => isAvatarId(p.avatar)));
});
