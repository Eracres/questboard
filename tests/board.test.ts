import { test } from "node:test";
import assert from "node:assert/strict";
import { addComment, addQuest, deleteQuest, levelFromXp, moveQuest, parseBoard, partyXp, seedBoard, updateQuest } from "../src/lib/board.ts";

test("seed limpio: todo en taberna, nada empezado ni completado", () => {
  const s = seedBoard(1);
  assert.ok(s.quests.length > 0);
  assert.ok(s.quests.every((q) => q.column === "taberna" && q.completedAt === null && q.comments.length === 0));
});

test("addQuest crea en taberna con XP según dificultad e ignora título vacío", () => {
  const s = addQuest(seedBoard(1), { title: "  Cazar goblins ", description: "", difficulty: "epica", assignee: "luna" }, 2);
  assert.equal(s.quests[0].title, "Cazar goblins");
  assert.equal(s.quests[0].column, "taberna");
  assert.equal(s.quests[0].xp, 300);
  assert.equal(addQuest(s, { title: " ", description: "", difficulty: "facil", assignee: "luna" }, 3), s);
});

test("moveQuest mueve, registra actividad y no duplica si ya está ahí", () => {
  const s0 = seedBoard(1);
  const s = moveQuest(s0, "q2", "botin", 5);
  assert.equal(s.quests.find((q) => q.id === "q2")?.column, "botin");
  assert.ok(s.activity.some((a) => /XP de botín/.test(a.text)));
  assert.equal(moveQuest(s, "q2", "botin", 6), s);
});

test("updateQuest recalcula XP y deleteQuest retira", () => {
  let s = updateQuest(seedBoard(1), "q3", { difficulty: "media" }, 2);
  assert.equal(s.quests.find((q) => q.id === "q3")?.xp, 120);
  s = deleteQuest(s, "q3", 3);
  assert.ok(!s.quests.some((q) => q.id === "q3"));
});

test("addComment añade y descarta vacíos", () => {
  let s = addComment(seedBoard(1), "q1", "Sergio", " ¡Vamos! ", 2);
  assert.equal(s.quests.find((q) => q.id === "q1")?.comments[0].text, "¡Vamos!");
  assert.equal(addComment(s, "q1", "Sergio", "  ", 3), s);
});

test("partyXp suma solo botín del aventurero y nivel crece con XP", () => {
  const s = seedBoard(1);
  assert.equal(partyXp(s, "sergio"), 0);
  assert.equal(levelFromXp(0), 1);
  assert.ok(levelFromXp(900) > levelFromXp(100));
});

test("parseBoard valida el estado guardado", () => {
  assert.equal(parseBoard(null), null);
  assert.equal(parseBoard("{nope"), null);
  assert.equal(parseBoard(JSON.stringify({ quests: [{ id: 1 }], activity: [] })), null);
  assert.ok(parseBoard(JSON.stringify(seedBoard(1))));
});
