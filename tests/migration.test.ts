import { test } from "node:test";
import assert from "node:assert/strict";
import {
  addComment, addQuest, addSpecialQuest, exportBoard, guildStats, importBoard,
  isExactLegacyDemo, LEGACY_DEMO_RESET_MIGRATION, loadBoard, loadBoardAndMigrate,
  migrateBoardState, moveQuest, playerAchievements, playerStats, resetBoard,
  saveBoard, seedBoard, updatePlayer, type BoardState,
} from "../src/lib/board.ts";

const NOW = new Date("2026-12-31T10:20:00").getTime();
const memStorage = () => {
  const mem = new Map<string, string>();
  return {
    mem,
    storage: {
      getItem: (k: string) => mem.get(k) ?? null,
      setItem: (k: string, v: string) => { mem.set(k, v); },
    },
  };
};

/** Estado exacto de la demo antigua de la captura de Sergio (sin marca de migración). */
function exactLegacyDemo(): BoardState {
  let s = seedBoard(NOW - 86_400_000);
  s = { ...s, epoch: 0, migrations: [] };
  s = updatePlayer(s, "sergio", { avatar: "dragon", color: "#fb7185" }, NOW - 1000);
  s = moveQuest(s, "q1", "aventura", NOW - 900);
  s = moveQuest(s, "q5", "aventura", NOW - 800);
  s = moveQuest(s, "q8", "aventura", NOW - 700);
  s = moveQuest(s, "q3", "botin", NOW - 86_400_000);
  s = moveQuest(s, "q6", "botin", NOW - 600);
  return { ...s, epoch: 0, migrations: [] };
}

test("captura Sergio: la migración automática deja estadísticas e hitos a cero sin clic", () => {
  const legacy = addSpecialQuest(exactLegacyDemo(), "nochevieja-12-uvas-2026", NOW - 500);
  const before = playerStats(legacy, "sergio", NOW)!;
  assert.equal(before.xp, 300);
  assert.equal(before.completed, 1);
  assert.equal(before.active, 1);
  assert.deepEqual(
    playerAchievements(legacy, "sergio", NOW).filter((a) => a.unlocked).map((a) => a.name),
    ["Primer botín", "Matadragones", "Héroe de emergencia"],
  );
  assert.equal(guildStats(legacy, NOW).totalXp, 350);
  assert.equal(guildStats(legacy, NOW).completed, 2);
  assert.equal(isExactLegacyDemo(legacy), true);

  // Aviso descartado / móvil / otra pestaña: basta cargar, no hay que pulsar nada.
  const { storage } = memStorage();
  saveBoard(storage, "k", legacy);
  const loaded = loadBoardAndMigrate(storage, "k", NOW)!;
  assert.equal(loaded.migrated, true);
  assert.equal(loaded.changed, true);

  const saved = loadBoard(storage, "k")!;
  assert.deepEqual(saved, loaded.state); // guardado inmediato
  assert.ok(saved.migrations?.includes(LEGACY_DEMO_RESET_MIGRATION));
  assert.ok((saved.epoch ?? 0) > 0);
  const after = playerStats(saved, "sergio", NOW)!;
  assert.equal(after.xp, 0);
  assert.equal(after.level, 1);
  assert.equal(after.completed, 0);
  assert.equal(after.active, 0);
  assert.equal(after.streakDays, 0);
  assert.equal(playerAchievements(saved, "sergio", NOW).filter((a) => a.unlocked).length, 0);
  assert.equal(playerAchievements(saved, "sergio", NOW).length, 12);
  const guild = guildStats(saved, NOW);
  assert.equal(guild.totalXp, 0);
  assert.equal(guild.completed, 0);
  assert.equal(guild.streakDays, 0);
  assert.ok(guild.ranking.every((r) => r.xp === 0 && r.level === 1 && r.completed === 0));
  assert.ok(saved.quests.every((q) => q.column === "taberna" && !q.completedAt && q.comments.length === 0));
  assert.equal(saved.activity.length, 1);
  assert.match(saved.activity[0].text, /automáticamente/);
  // Party/avatar personalizados y misión de las 12 uvas conservados.
  assert.deepEqual(saved.players, legacy.players);
  assert.equal(saved.players.find((p) => p.id === "sergio")?.avatar, "dragon");
  const uvas = saved.quests.find((q) => q.id === "tpl-nochevieja-12-uvas-2026")!;
  assert.equal(uvas.column, "taberna");
  assert.equal(uvas.xp, 120);
  assert.equal(uvas.assignee, "sergio");
});

test("la migración no se repite ni borra progreso real posterior", () => {
  const { storage } = memStorage();
  saveBoard(storage, "k", exactLegacyDemo());
  const migrated = loadBoardAndMigrate(storage, "k", NOW)!.state;
  // Sergio empieza de verdad: completa q6 otra vez (300 XP, 3 hitos).
  let real = moveQuest(migrated, "q6", "botin", NOW + 1000);
  real = moveQuest(real, "q1", "aventura", NOW + 2000);
  saveBoard(storage, "k", real);
  const reloaded = loadBoardAndMigrate(storage, "k", NOW + 3000)!;
  assert.equal(reloaded.migrated, false);
  assert.equal(reloaded.changed, false);
  assert.equal(playerStats(reloaded.state, "sergio", NOW + 3000)?.xp, 300);
  assert.equal(playerAchievements(reloaded.state, "sergio", NOW + 3000).filter((a) => a.unlocked).length, 3);
});

test("estado no exacto: no se borra progreso real, solo se marca la migración", () => {
  const variants: BoardState[] = [
    addQuest(exactLegacyDemo(), { title: "Mi misión real", description: "", difficulty: "media", assignee: "sergio" }, NOW),
    addComment(exactLegacyDemo(), "q6", "Sergio", "¡Lo hice yo!", NOW),
    { ...exactLegacyDemo(), quests: exactLegacyDemo().quests.filter((q) => q.id !== "q8") },
    // Tras un reset manual (epoch > 0), el mismo progreso ya es real.
    { ...resetBoard(seedBoard(NOW), NOW), migrations: [], quests: exactLegacyDemo().quests },
  ];
  for (const variant of variants) {
    assert.equal(isExactLegacyDemo(variant), false);
    const result = migrateBoardState(variant, NOW + 1);
    assert.equal(result.migrated, false);
    assert.deepEqual(result.state.quests, variant.quests);
    assert.ok(result.state.migrations?.includes(LEGACY_DEMO_RESET_MIGRATION));
  }
});

test("importar un export legacy exacto entra a cero; uno real se conserva", () => {
  const legacyExport = JSON.stringify({
    app: "questboard", version: 4, exportedAt: new Date(NOW).toISOString(), state: exactLegacyDemo(),
  });
  const imported = importBoard(legacyExport, NOW + 1)!;
  assert.equal(guildStats(imported, NOW + 1).totalXp, 0);
  assert.equal(playerAchievements(imported, "sergio", NOW + 1).filter((a) => a.unlocked).length, 0);
  assert.ok(imported.migrations?.includes(LEGACY_DEMO_RESET_MIGRATION));

  const real = addQuest(exactLegacyDemo(), { title: "Real", description: "", difficulty: "facil", assignee: "sergio" }, NOW);
  const importedReal = importBoard(exportBoard(real, NOW), NOW + 1)!;
  assert.equal(guildStats(importedReal, NOW + 1).totalXp, 350);
  assert.ok(importedReal.quests.some((q) => q.title === "Real"));
});
