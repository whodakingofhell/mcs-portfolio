import { NextResponse } from "next/server";
import { estimate } from "@/content/sandbox";
import { guard, readJson } from "@/lib/security";

const ALLOWED = new Set(["roi"]);

function num(v: unknown, min: number, max: number) {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(Math.max(n, min), max) : min;
}

export async function POST(req: Request, ctx: { params: Promise<{ workflow: string }> }) {
  const { workflow } = await ctx.params;
  if (!ALLOWED.has(workflow)) {
    return NextResponse.json({ error: "Unknown workflow" }, { status: 404 });
  }

  const blocked = guard(req, { name: "sandbox", limit: 20, windowMs: 60_000 });
  if (blocked) return blocked;

  const parsed = await readJson(req, 4_000);
  if (!parsed.ok) return parsed.res;
  const body = parsed.body;

  const input = {
    runsPerWeek: num(body.runsPerWeek, 0, 10_000),
    minutesPerRun: num(body.minutesPerRun, 0, 600),
    people: num(body.people, 0, 1_000),
    coverage: num(body.coverage, 0, 100),
    hourlyRate: num(body.hourlyRate, 0, 100_000),
  };

  // The webhook URL comes only from server env, never from the request, so it can't be used for SSRF.
  const hook = process.env.SANDBOX_WEBHOOK_URL;
  if (hook) {
    let result: unknown = null;
    try {
      const res = await fetch(hook, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workflow, input }),
        signal: AbortSignal.timeout(8_000),
      });
      if (!res.ok) return NextResponse.json({ error: "Workflow failed" }, { status: 502 });
      // Only pass back a capped JSON result from the live workflow.
      const text = (await res.text()).slice(0, 8_000);
      try { result = JSON.parse(text); } catch { result = null; }
    } catch {
      return NextResponse.json({ error: "Workflow unreachable" }, { status: 502 });
    }
    return NextResponse.json({ mode: "live", workflow, receivedAt: new Date().toISOString(), result });
  }

  return NextResponse.json({
    mode: "mock",
    workflow,
    receivedAt: new Date().toISOString(),
    result: estimate(input),
  });
}
