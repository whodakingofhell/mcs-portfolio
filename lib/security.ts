import { NextResponse } from "next/server";

/**
 * Shared guards for API routes.
 * There is no database, so SQL/NoSQL injection has no target; every input is
 * still length-capped, type-checked, and HTML-escaped before it goes anywhere.
 */

const buckets = new Map<string, number[]>();

/** Sliding-window limit per key. Per server instance: a first line, not a guarantee. */
export function rateLimited(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const recent = (buckets.get(key) ?? []).filter((t) => now - t < windowMs);
  recent.push(now);
  buckets.set(key, recent);
  if (buckets.size > 5_000) {
    for (const [k, v] of buckets) if (now - v[v.length - 1] > windowMs) buckets.delete(k);
  }
  return recent.length > limit;
}

export function clientIp(req: Request): string {
  return req.headers.get("x-real-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
}

/** Rejects cross-site POSTs: the Origin header must match this site's host. */
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

/** Reads a JSON object body with a content-type check and a hard size cap. */
export async function readJson(
  req: Request,
  maxBytes: number,
): Promise<{ ok: true; body: Record<string, unknown> } | { ok: false; res: NextResponse }> {
  if (!req.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
    return { ok: false, res: NextResponse.json({ error: "Expected JSON" }, { status: 415 }) };
  }
  const declared = Number(req.headers.get("content-length") ?? 0);
  if (declared > maxBytes) {
    return { ok: false, res: NextResponse.json({ error: "Payload too large" }, { status: 413 }) };
  }
  const raw = await req.text();
  if (raw.length > maxBytes) {
    return { ok: false, res: NextResponse.json({ error: "Payload too large" }, { status: 413 }) };
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("not an object");
    return { ok: true, body: parsed as Record<string, unknown> };
  } catch {
    return { ok: false, res: NextResponse.json({ error: "Invalid JSON" }, { status: 400 }) };
  }
}

export function guard(req: Request, opts: { name: string; limit: number; windowMs: number }): NextResponse | null {
  if (!sameOrigin(req)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  if (rateLimited(`${opts.name}:${clientIp(req)}`, opts.limit, opts.windowMs)) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429, headers: { "Retry-After": "60" } });
  }
  return null;
}
