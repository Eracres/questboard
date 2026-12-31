import { test } from "node:test";
import assert from "node:assert/strict";
import {
  addComment, addQuest, addSpecialQuest, exportBoard, guildStats, importBoard,
  isExactLegacyDemo, isLegacyDemoProgress, LEGACY_DEMO_RESET_MIGRATION,
  LEGACY_DEMO_RESET_MIGRATION_V2, loadBoard, loadBoardAndMigrate,
  migrateBoardState, moveQuest, playerAchievements, playerStats, resetBoard,
  saveBoard, seedBoard, updatePlayer, updateQuest, type BoardState,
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
  // Botín con fecha de la demo antigua (antes del seed limpio del 30 dic).
  s = moveQuest(s, "q3", "botin", NOW - 2 * 86_400_000);
  s = moveQuest(s, "q6", "botin", NOW - 2 * 86_400_000 + 600);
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
  assert.ok(saved.migrations?.includes(LEGACY_DEMO_RESET_MIGRATION_V2));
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

test("variaciones de la demo antigua también se reinician (v2), conservando lo propio", () => {
  const variants: BoardState[] = [
    addQuest(exactLegacyDemo(), { title: "Mi misión real", description: "", difficulty: "media", assignee: "luna" }, NOW),
    addComment(exactLegacyDemo(), "q6", "Sergio", "¡Lo hice yo!", NOW),
    { ...exactLegacyDemo(), quests: exactLegacyDemo().quests.filter((q) => q.id !== "q8") },
    moveQuest(exactLegacyDemo(), "q5", "taberna", NOW), // columna parcialmente cambiada
    updateQuest(exactLegacyDemo(), "q6", { description: "Editada", priority: "alta" }, NOW),
    moveQuest(addQuest(exactLegacyDemo(), { title: "En marcha", description: "", difficulty: "facil", assignee: "luna" }, NOW), `q${NOW}`, "aventura", NOW),
  ];
  for (const variant of variants) {
    assert.equal(isExactLegacyDemo(variant), false);
    assert.equal(isLegacyDemoProgress(variant), true);
    const result = migrateBoardState(variant, NOW + 1);
    assert.equal(result.migrated, true);
    assert.equal(guildStats(result.state, NOW + 1).totalXp, 0);
    assert.equal(playerAchievements(result.state, "sergio", NOW + 1).filter((a) => a.unlocked).length, 0);
    assert.ok(result.state.quests.every((q) => q.column === "taberna" && !q.completedAt && q.comments.length === 0));
    assert.ok(result.state.migrations?.includes(LEGACY_DEMO_RESET_MIGRATION_V2));
  }
  // La misión propia no se borra: vuelve a la Taberna sin progreso.
  const conPropia = migrateBoardState(variants[0], NOW + 1).state;
  const propia = conPropia.quests.find((q) => q.title === "Mi misión real")!;
  assert.equal(propia.column, "taberna");
  assert.equal(propia.assignee, "luna");
});

test("captura móvil Sergio: v1 marcada sin resetear, la v2 deja 0/12 al cargar", () => {
  // Estado del móvil: Sergio Paladín Nv.2, 300 XP, 1 de 3 asignadas (q1 en
  // aventura, q6 en botín y las uvas en Taberna), hitos 3/12. La v1 ya cargó
  // y quedó marcada sin resetear porque el estado no era exacto (comentario,
  // misión propia, q8 borrada y q5 devuelta a la Taberna).
  let legacy = exactLegacyDemo();
  legacy = addSpecialQuest(legacy, "nochevieja-12-uvas-2026", NOW - 500);
  legacy = updatePlayer(legacy, "sergio", { role: "Paladín del código", avatar: "paladin", color: "#f59e0b" }, NOW - 400);
  legacy = addComment(legacy, "q6", "Sergio", "Ticket cerrado", NOW - 300);
  legacy = addQuest(legacy, { title: "Comprar cotillón", description: "", difficulty: "facil", assignee: "luna" }, NOW - 200);
  legacy = moveQuest(legacy, "q5", "taberna", NOW - 100);
  legacy = { ...legacy, epoch: 0, migrations: [LEGACY_DEMO_RESET_MIGRATION],
    quests: legacy.quests.filter((q) => q.id !== "q8") };
  const before = playerStats(legacy, "sergio", NOW)!;
  assert.equal(before.assigned, 3);
  assert.equal(before.completed, 1);
  assert.equal(before.active, 1);
  assert.equal(before.xp, 300);
  assert.equal(before.level, 2);
  assert.equal(playerAchievements(legacy, "sergio", NOW).filter((a) => a.unlocked).length, 3);
  assert.equal(isExactLegacyDemo(legacy), false);
  assert.equal(isLegacyDemoProgress(legacy), true);

  const { storage } = memStorage();
  saveBoard(storage, "k", legacy);
  const loaded = loadBoardAndMigrate(storage, "k", NOW + 1)!;
  assert.equal(loaded.migrated, true);
  const saved = loadBoard(storage, "k")!;
  assert.deepEqual(saved, loaded.state); // guardado inmediato
  const after = playerStats(saved, "sergio", NOW + 1)!;
  assert.equal(after.xp, 0);
  assert.equal(after.level, 1);
  assert.equal(after.completed, 0);
  assert.equal(after.active, 0);
  assert.equal(playerAchievements(saved, "sergio", NOW + 1).filter((a) => a.unlocked).length, 0);
  assert.equal(playerAchievements(saved, "sergio", NOW + 1).length, 12);
  assert.equal(guildStats(saved, NOW + 1).totalXp, 0);
  assert.ok(saved.quests.every((q) => q.column === "taberna" && !q.completedAt && q.comments.length === 0));
  assert.equal(saved.activity.length, 1);
  // Party/avatar/título, uvas y misión propia conservados.
  assert.deepEqual(saved.players, legacy.players);
  assert.equal(saved.quests.find((q) => q.id === "tpl-nochevieja-12-uvas-2026")?.assignee, "sergio");
  assert.equal(saved.quests.find((q) => q.title === "Comprar cotillón")?.column, "taberna");
  assert.ok(saved.migrations?.includes(LEGACY_DEMO_RESET_MIGRATION_V2));
});

test("progreso real no se borra: seed limpio posterior, misión propia en botín o reset previo", () => {
  // Visita nueva tras el seed limpio que completa q6 y empieza q1 de verdad
  // (mismas cifras que la captura, pero completado después del corte).
  let real: BoardState = { ...seedBoard(NOW - 1000), epoch: 0, migrations: [LEGACY_DEMO_RESET_MIGRATION] };
  real = moveQuest(real, "q6", "botin", NOW);
  real = moveQuest(real, "q1", "aventura", NOW);
  assert.equal(playerStats(real, "sergio", NOW)?.xp, 300);
  assert.equal(isLegacyDemoProgress(real), false);
  const kept = migrateBoardState(real, NOW + 1);
  assert.equal(kept.migrated, false);
  assert.deepEqual(kept.state.quests, real.quests);
  assert.ok(kept.state.migrations?.includes(LEGACY_DEMO_RESET_MIGRATION_V2));

  // Misión propia completada sobre la demo antigua: progreso inequívoco.
  let propia = addQuest(exactLegacyDemo(), { title: "Real", description: "", difficulty: "facil", assignee: "sergio" }, NOW);
  propia = moveQuest(propia, propia.quests[0].id, "botin", NOW);
  assert.equal(isLegacyDemoProgress(propia), false);
  assert.equal(migrateBoardState(propia, NOW + 1).migrated, false);

  // Tras un reset manual (epoch > 0), el mismo progreso ya es real.
  const trasReset = { ...resetBoard(seedBoard(NOW), NOW), migrations: [], quests: exactLegacyDemo().quests };
  assert.equal(isLegacyDemoProgress(trasReset), false);
  assert.equal(migrateBoardState(trasReset, NOW + 1).migrated, false);
});

test("importar un export legacy entra a cero; uno real se conserva", () => {
  const legacyExport = JSON.stringify({
    app: "questboard", version: 4, exportedAt: new Date(NOW).toISOString(), state: exactLegacyDemo(),
  });
  const imported = importBoard(legacyExport, NOW + 1)!;
  assert.equal(guildStats(imported, NOW + 1).totalXp, 0);
  assert.equal(playerAchievements(imported, "sergio", NOW + 1).filter((a) => a.unlocked).length, 0);
  assert.ok(imported.migrations?.includes(LEGACY_DEMO_RESET_MIGRATION_V2));

  let real: BoardState = { ...seedBoard(NOW - 1000), epoch: 0, migrations: [LEGACY_DEMO_RESET_MIGRATION] };
  real = addQuest(real, { title: "Real", description: "", difficulty: "facil", assignee: "sergio" }, NOW);
  real = moveQuest(real, real.quests[0].id, "botin", NOW);
  const importedReal = importBoard(exportBoard(real, NOW), NOW + 1)!;
  assert.equal(guildStats(importedReal, NOW + 1).totalXp, 50);
  assert.ok(importedReal.quests.some((q) => q.title === "Real" && q.column === "botin"));
});
