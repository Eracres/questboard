import { NextResponse } from "next/server";
import { drizzleSharedBoardRepo, hasDatabaseUrl } from "@/lib/shared-repo";
import { createSharedBoard, getSharedBoard, updateSharedBoard, type SharedResult } from "@/lib/shared-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };
const MAX_BODY_BYTES = 600 * 1024;

// Límite básico por IP en memoria (suficiente para una demo gratuita):
// frena fuerza bruta de códigos y creación masiva de tableros.
const hits = new Map<string, number[]>();
function rateLimited(request: Request, bucket: string, limit: number): boolean {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const key = `${bucket}:${ip}`;
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < 60_000);
  recent.push(now);
  hits.set(key, recent);
  return recent.length > limit;
}

function respond(result: SharedResult): NextResponse {
  return NextResponse.json(result, { status: result.status, headers: NO_STORE });
}

function notConfigured(): NextResponse {
  return NextResponse.json(
    { ok: false, error: "Los tableros compartidos aún no están activados en el servidor (falta DATABASE_URL). Tu tablero local sigue funcionando." },
    { status: 503, headers: NO_STORE },
  );
}

async function readJson(request: Request): Promise<Record<string, unknown> | null> {
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) return null;
  try {
    const data = JSON.parse(text) as unknown;
    return data && typeof data === "object" ? data as Record<string, unknown> : null;
  } catch { return null; }
}

/** GET ?code=QB-… → estado actual (polling de sincronización). */
export async function GET(request: Request): Promise<NextResponse> {
  if (!hasDatabaseUrl()) return notConfigured();
  if (rateLimited(request, "get", 120)) {
    return NextResponse.json({ ok: false, error: "Demasiadas peticiones; espera un momento" }, { status: 429, headers: NO_STORE });
  }
  const code = new URL(request.url).searchParams.get("code");
  return respond(await getSharedBoard(drizzleSharedBoardRepo, code));
}

/** POST {action:"create",state} | {action:"join",code} */
export async function POST(request: Request): Promise<NextResponse> {
  if (!hasDatabaseUrl()) return notConfigured();
  const body = await readJson(request);
  if (!body) return NextResponse.json({ ok: false, error: "Petición no válida" }, { status: 400, headers: NO_STORE });
  if (body.action === "create") {
    if (rateLimited(request, "create", 10)) {
      return NextResponse.json({ ok: false, error: "Demasiados tableros creados; espera un momento" }, { status: 429, headers: NO_STORE });
    }
    return respond(await createSharedBoard(drizzleSharedBoardRepo, body.state));
  }
  if (body.action === "join") {
    if (rateLimited(request, "join", 30)) {
      return NextResponse.json({ ok: false, error: "Demasiados intentos; espera un momento" }, { status: 429, headers: NO_STORE });
    }
    return respond(await getSharedBoard(drizzleSharedBoardRepo, body.code));
  }
  return NextResponse.json({ ok: false, error: "Acción no válida" }, { status: 400, headers: NO_STORE });
}

/** PUT {code, baseVersion, state} → guardado con concurrencia optimista. */
export async function PUT(request: Request): Promise<NextResponse> {
  if (!hasDatabaseUrl()) return notConfigured();
  if (rateLimited(request, "put", 180)) {
    return NextResponse.json({ ok: false, error: "Demasiadas peticiones; espera un momento" }, { status: 429, headers: NO_STORE });
  }
  const body = await readJson(request);
  if (!body) return NextResponse.json({ ok: false, error: "Petición no válida" }, { status: 400, headers: NO_STORE });
  return respond(await updateSharedBoard(drizzleSharedBoardRepo, body.code, body.baseVersion, body.state));
}
