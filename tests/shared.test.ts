import assert from "node:assert/strict";
import test from "node:test";
import { addNikoStark, addPlayer, moveQuest, partyXp, playerAchievements, seedBoard } from "../src/lib/board.ts";
import { inviteCodeFromBytes, invitePath, normalizeInviteCode, parseSharedSession } from "../src/lib/shared.ts";
import {
  MemorySharedBoardRepo, createSharedBoard, getSharedBoard, hashInviteCode,
  updateSharedBoard, validateSharedState,
} from "../src/lib/shared-service.ts";

const NOW = Date.UTC(2026, 11, 31, 12, 0, 0);

test("código de invitación: formato, normalización y enlace", () => {
  const code = inviteCodeFromBytes(new Uint8Array(24).map((_, i) => i * 7));
  assert.match(code, /^QB-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
  assert.equal(normalizeInviteCode(code.toLowerCase().replaceAll("-", "")), code);
  assert.equal(normalizeInviteCode(code.slice(3)), code);
  assert.equal(normalizeInviteCode("QB-0000-1111-2222"), null);
  assert.equal(normalizeInviteCode("hola"), null);
  assert.equal(invitePath(code), `/?board=${code}#tablero`);
  assert.deepEqual(parseSharedSession(JSON.stringify({ code, version: 3 })), { code, version: 3 });
  assert.equal(parseSharedSession("nope"), null);
});

test("crear sube el tablero local de Sergio con Niko Stark y las uvas; unirse lo descarga en otro móvil", async () => {
  const repo = new MemorySharedBoardRepo();
  const local = addNikoStark(seedBoard(NOW), NOW);
  const created = await createSharedBoard(repo, local, NOW, () => "QB-ABCD-EFGH-JKMN");
  assert.equal(created.ok, true);
  if (!created.ok) return;
  assert.equal(created.version, 1);
  // El código no se guarda en claro: la clave es su hash.
  assert.equal(await repo.getByHash("QB-ABCD-EFGH-JKMN"), null);
  assert.ok(await repo.getByHash(hashInviteCode(created.code!)));

  const joined = await getSharedBoard(repo, "abcd efgh jkmn");
  assert.equal(joined.ok, true);
  if (!joined.ok) return;
  assert.ok(joined.state.players.some((p) => p.name === "Niko Stark"));
  assert.ok(joined.state.quests.some((q) => q.id === "tpl-nochevieja-12-uvas-2026"));
});

test("Sweet_chili se une desde su móvil y Sergio ve su perfil y el XP compartido", async () => {
  const repo = new MemorySharedBoardRepo();
  const created = await createSharedBoard(repo, addNikoStark(seedBoard(NOW), NOW), NOW, () => "QB-ABCD-EFGH-JKMN");
  assert.equal(created.ok, true);
  if (!created.ok) return;

  // Móvil de Sweet_chili: descarga, crea su perfil y completa las uvas en equipo.
  const hers = await getSharedBoard(repo, created.code!);
  assert.equal(hers.ok, true);
  if (!hers.ok) return;
  let board = addPlayer(hers.state, { name: "Sweet_chili", role: "Asesino", emoji: "🥷", avatar: "asesino" }, NOW);
  board = moveQuest(board, "tpl-nochevieja-12-uvas-2026", "botin", NOW);
  const saved = await updateSharedBoard(repo, created.code!, hers.version, board, NOW + 1000);
  assert.equal(saved.ok, true);
  if (!saved.ok) return;
  assert.equal(saved.version, 2);

  // Móvil de Sergio: al sincronizar ve a Sweet_chili y los 120 XP de cada uno.
  const his = await getSharedBoard(repo, created.code!);
  assert.equal(his.ok, true);
  if (!his.ok) return;
  assert.ok(his.state.players.some((p) => p.name === "Sweet_chili"));
  assert.equal(partyXp(his.state, "sergio"), 120);
  const niko = his.state.players.find((p) => p.name === "Niko Stark")!;
  assert.equal(partyXp(his.state, niko.id), 120);
  assert.equal(playerAchievements(his.state, "sergio").filter((a) => a.unlocked).length, 1);
});

test("concurrencia optimista: guardar con versión vieja da 409 y no pisa cambios", async () => {
  const repo = new MemorySharedBoardRepo();
  const created = await createSharedBoard(repo, seedBoard(NOW), NOW, () => "QB-ABCD-EFGH-JKMN");
  assert.equal(created.ok, true);
  if (!created.ok) return;
  const first = await updateSharedBoard(repo, created.code!, 1, addPlayer(created.state, { name: "Sweet_chili" }, NOW), NOW + 1);
  assert.equal(first.ok, true);
  const stale = await updateSharedBoard(repo, created.code!, 1, seedBoard(NOW), NOW + 2);
  assert.equal(stale.ok, false);
  if (stale.ok) return;
  assert.equal(stale.status, 409);
  assert.equal(stale.version, 2);
  assert.ok(stale.state?.players.some((p) => p.name === "Sweet_chili"));
});

test("validación: estados inválidos o enormes se rechazan; código desconocido 404", async () => {
  const repo = new MemorySharedBoardRepo();
  assert.equal(validateSharedState(null), null);
  assert.equal(validateSharedState({ quests: "no", activity: [] }), null);
  assert.equal((await createSharedBoard(repo, { nope: true }, NOW)).ok, false);
  const missing = await getSharedBoard(repo, "QB-ABCD-EFGH-JKMN");
  assert.equal(missing.ok, false);
  if (!missing.ok) assert.equal(missing.status, 404);
  assert.equal((await getSharedBoard(repo, "basura")).ok, false);
});
