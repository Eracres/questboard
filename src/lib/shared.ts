/** Ayudas puras del tablero compartido (cliente y servidor). */

// Alfabeto sin caracteres ambiguos (0/O, 1/I/L) para dictar el código.
export const INVITE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const INVITE_GROUPS = 3;
export const INVITE_GROUP_LENGTH = 4;

/** Código tipo QB-XXXX-XXXX-XXXX a partir de bytes aleatorios. */
export function inviteCodeFromBytes(bytes: Uint8Array): string {
  const total = INVITE_GROUPS * INVITE_GROUP_LENGTH;
  if (bytes.length < total) throw new Error("Faltan bytes aleatorios para el código");
  const chars = Array.from(bytes.slice(0, total), (b) => INVITE_ALPHABET[b % INVITE_ALPHABET.length]);
  const groups: string[] = [];
  for (let i = 0; i < INVITE_GROUPS; i++) {
    groups.push(chars.slice(i * INVITE_GROUP_LENGTH, (i + 1) * INVITE_GROUP_LENGTH).join(""));
  }
  return `QB-${groups.join("-")}`;
}

/** Acepta el código con o sin guiones/prefijo y en cualquier caja. */
export function normalizeInviteCode(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const compact = raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const body = compact.startsWith("QB") ? compact.slice(2) : compact;
  if (body.length !== INVITE_GROUPS * INVITE_GROUP_LENGTH) return null;
  if (![...body].every((c) => INVITE_ALPHABET.includes(c))) return null;
  const groups: string[] = [];
  for (let i = 0; i < INVITE_GROUPS; i++) {
    groups.push(body.slice(i * INVITE_GROUP_LENGTH, (i + 1) * INVITE_GROUP_LENGTH));
  }
  return `QB-${groups.join("-")}`;
}

export function invitePath(code: string): string {
  return `/?board=${encodeURIComponent(code)}#tablero`;
}

export interface SharedSession { code: string; version: number }

export function parseSharedSession(raw: string | null): SharedSession | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as Partial<SharedSession>;
    const code = normalizeInviteCode(data.code);
    if (!code || typeof data.version !== "number" || data.version < 1) return null;
    return { code, version: Math.floor(data.version) };
  } catch { return null; }
}
