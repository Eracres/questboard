import { and, eq } from "drizzle-orm";
import { getDb, hasDatabaseUrl } from "@/db";
import { sharedBoards } from "@/db/schema";
import type { BoardState } from "@/lib/board";
import type { SharedBoardRecord, SharedBoardRepo } from "@/lib/shared-service";

export { hasDatabaseUrl };

function toRecord(row: typeof sharedBoards.$inferSelect): SharedBoardRecord {
  return {
    inviteCodeHash: row.inviteCodeHash,
    state: row.state,
    version: row.version,
    updatedAt: row.updatedAt.getTime(),
  };
}

/** Persistencia Neon/Drizzle del tablero compartido (solo servidor). */
export const drizzleSharedBoardRepo: SharedBoardRepo = {
  async create(record) {
    const inserted = await getDb().insert(sharedBoards).values({
      inviteCodeHash: record.inviteCodeHash,
      state: record.state,
      version: record.version,
      updatedAt: new Date(record.updatedAt),
    }).onConflictDoNothing({ target: sharedBoards.inviteCodeHash })
      .returning({ id: sharedBoards.id });
    return inserted.length > 0;
  },
  async getByHash(hash) {
    const rows = await getDb().select().from(sharedBoards)
      .where(eq(sharedBoards.inviteCodeHash, hash)).limit(1);
    return rows[0] ? toRecord(rows[0]) : null;
  },
  async updateIfVersion(hash, baseVersion, state: BoardState, now) {
    const updated = await getDb().update(sharedBoards).set({
      state,
      version: baseVersion + 1,
      updatedAt: new Date(now),
    }).where(and(
      eq(sharedBoards.inviteCodeHash, hash),
      eq(sharedBoards.version, baseVersion),
    )).returning();
    return updated[0] ? toRecord(updated[0]) : null;
  },
};
