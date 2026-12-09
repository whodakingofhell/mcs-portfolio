import { NextResponse } from "next/server";
import { estimate } from "@/content/sandbox";

const ALLOWED = new Set(["roi"]);
const MAX_BODY = 4_000;

function num(v: unknown, min: number, max: number) {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(Math.max(n, min), max) : min;
}

export async function POST(req: Request, ctx: { params: Promise<{ workflow: string }> }) {
  const { workflow } = await ctx.params;
  if (!ALLOWED.has(workflow)) {
    return NextResponse.json({ error: "Unknown workflow" }, { status: 404 });
  }

  const raw = await req.text();
  if (raw.length > MAX_BODY) return NextResponse.json({ error: "Payload too large" }, { status: 413 });

  let body: Record<string, unknown>;
  try {
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const input = {
    runsPerWeek: num(body.runsPerWeek, 0, 10_000),
    minutesPerRun: num(body.minutesPerRun, 0, 600),
    people: num(body.people, 0, 1_000),
    coverage: num(body.coverage, 0, 100),
    hourlyRate: num(body.hourlyRate, 0, 100_000),
  };

  const hook = process.env.SANDBOX_WEBHOOK_URL;
  if (hook) {
    const res = await fetch(hook, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ workflow, input }),
      signal: AbortSignal.timeout(8_000),
    });
    const result = await res.json().catch(() => null);
    return NextResponse.json({ mode: "live", workflow, receivedAt: new Date().toISOString(), result });
  }

  return NextResponse.json({
    mode: "mock",
    workflow,
    receivedAt: new Date().toISOString(),
    result: estimate(input),
  });
}
