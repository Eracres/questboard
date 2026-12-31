import { createHash, randomBytes } from "node:crypto";
import { migrateBoardState, parseBoard, type BoardState } from "./board.ts";
import { inviteCodeFromBytes, normalizeInviteCode } from "./shared.ts";

/**
 * Lógica del tablero compartido, separada del transporte (API) y de la
 * persistencia (Drizzle/Neon) para poder probarla con un repo en memoria.
 * El código de invitación es la credencial: alta entropía, guardado solo
 * como hash SHA-256 con dominio propio.
 */

export interface SharedBoardRecord {
  inviteCodeHash: string;
  state: BoardState;
  version: number;
  updatedAt: number;
}

export interface SharedBoardRepo {
  create(record: SharedBoardRecord): Promise<boolean>; // false si el hash ya existía
  getByHash(hash: string): Promise<SharedBoardRecord | null>;
  /** Actualiza solo si la versión guardada es baseVersion (concurrencia optimista). */
  updateIfVersion(hash: string, baseVersion: number, state: BoardState, now: number): Promise<SharedBoardRecord | null>;
}

export function hashInviteCode(code: string): string {
  return createHash("sha256").update(`questboard-invite-v1:${code}`).digest("hex");
}

export function generateInviteCode(): string {
  return inviteCodeFromBytes(randomBytes(24));
}

const MAX_STATE_BYTES = 512 * 1024;

/** Valida y normaliza un estado recibido; null si no es un tablero válido. */
export function validateSharedState(raw: unknown, now = Date.now()): BoardState | null {
  if (!raw || typeof raw !== "object") return null;
  const json = JSON.stringify(raw);
  if (json.length > MAX_STATE_BYTES) return null;
  const parsed = parseBoard(json);
  if (!parsed) return null;
  if (parsed.players.length > 50 || parsed.quests.length > 500) return null;
  return migrateBoardState(parsed, now).state;
}

export type SharedResult =
  | { ok: true; status: 200 | 201; code?: string; version: number; state: BoardState; updatedAt: number }
  | { ok: false; status: 400 | 404 | 409; error: string; version?: number; state?: BoardState; updatedAt?: number };

const invalidCode: SharedResult = { ok: false, status: 400, error: "Código de invitación no válido" };
const notFound: SharedResult = { ok: false, status: 404, error: "No existe ningún tablero con ese código" };

export async function createSharedBoard(
  repo: SharedBoardRepo, rawState: unknown, now = Date.now(),
  makeCode: () => string = generateInviteCode,
): Promise<SharedResult> {
  const state = validateSharedState(rawState, now);
  if (!state) return { ok: false, status: 400, error: "El tablero enviado no es válido" };
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = makeCode();
    const record: SharedBoardRecord = { inviteCodeHash: hashInviteCode(code), state, version: 1, updatedAt: now };
    if (await repo.create(record)) {
      return { ok: true, status: 201, code, version: 1, state, updatedAt: now };
    }
  }
  return { ok: false, status: 409, error: "No se pudo generar un código único; inténtalo otra vez" };
}

export async function getSharedBoard(repo: SharedBoardRepo, rawCode: unknown): Promise<SharedResult> {
  const code = normalizeInviteCode(rawCode);
  if (!code) return invalidCode;
  const record = await repo.getByHash(hashInviteCode(code));
  if (!record) return notFound;
  return { ok: true, status: 200, version: record.version, state: record.state, updatedAt: record.updatedAt };
}

export async function updateSharedBoard(
  repo: SharedBoardRepo, rawCode: unknown, baseVersion: unknown, rawState: unknown, now = Date.now(),
): Promise<SharedResult> {
  const code = normalizeInviteCode(rawCode);
  if (!code) return invalidCode;
  if (typeof baseVersion !== "number" || !Number.isInteger(baseVersion) || baseVersion < 1) {
    return { ok: false, status: 400, error: "Falta la versión base del tablero" };
  }
  const state = validateSharedState(rawState, now);
  if (!state) return { ok: false, status: 400, error: "El tablero enviado no es válido" };
  const hash = hashInviteCode(code);
  const updated = await repo.updateIfVersion(hash, baseVersion, state, now);
  if (updated) {
    return { ok: true, status: 200, version: updated.version, state: updated.state, updatedAt: updated.updatedAt };
  }
  const current = await repo.getByHash(hash);
  if (!current) return notFound;
  // Conflicto: otro dispositivo guardó antes. Devolvemos el estado vigente
  // para que el cliente lo adopte en vez de pisarlo.
  return {
    ok: false, status: 409,
    error: "Otro dispositivo guardó cambios antes; se ha cargado la versión más reciente",
    version: current.version, state: current.state, updatedAt: current.updatedAt,
  };
}

/** Repo en memoria para tests (misma semántica que el de Drizzle). */
export class MemorySharedBoardRepo implements SharedBoardRepo {
  private rows = new Map<string, SharedBoardRecord>();
  async create(record: SharedBoardRecord): Promise<boolean> {
    if (this.rows.has(record.inviteCodeHash)) return false;
    this.rows.set(record.inviteCodeHash, structuredClone(record));
    return true;
  }
  async getByHash(hash: string): Promise<SharedBoardRecord | null> {
    const row = this.rows.get(hash);
    return row ? structuredClone(row) : null;
  }
  async updateIfVersion(hash: string, baseVersion: number, state: BoardState, now: number): Promise<SharedBoardRecord | null> {
    const row = this.rows.get(hash);
    if (!row || row.version !== baseVersion) return null;
    const updated = { ...row, state: structuredClone(state), version: row.version + 1, updatedAt: now };
    this.rows.set(hash, updated);
    return structuredClone(updated);
  }
}
