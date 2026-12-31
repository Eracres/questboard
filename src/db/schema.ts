import { integer, jsonb, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import type { BoardState } from "@/lib/board";

/**
 * Un tablero compartido por fila. El código de invitación nunca se guarda
 * en claro: solo su hash SHA-256. `version` es el control de concurrencia
 * optimista: cada guardado exige la versión que el cliente leyó.
 */
export const sharedBoards = pgTable("shared_boards", {
  id: uuid("id").defaultRandom().primaryKey(),
  inviteCodeHash: text("invite_code_hash").notNull().unique(),
  state: jsonb("state").$type<BoardState>().notNull(),
  version: integer("version").notNull().default(1),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type SharedBoardRow = typeof sharedBoards.$inferSelect;
