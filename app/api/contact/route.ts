import { NextResponse } from "next/server";
import { guard, readJson } from "@/lib/security";

const ROLES = new Set(["Automation & AI", "Full-Stack Dev", "UI/UX & Graphics", "Not sure yet"]);

function clean(v: unknown, max: number) {
  // Strip control characters (incl. CR/LF, which could inject email headers) and cap length.
  return typeof v === "string" ? v.replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, "").trim().slice(0, max) : "";
}
function oneLine(s: string) {
  return s.replace(/[\r\n]+/g, " ");
}
function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

export async function POST(req: Request) {
  const blocked = guard(req, { name: "contact", limit: 5, windowMs: 10 * 60_000 });
  if (blocked) return blocked;

  const parsed = await readJson(req, 8_000);
  if (!parsed.ok) return parsed.res;
  const body = parsed.body;

  // Honeypot: real visitors never fill this field.
  if (clean(body.website, 200)) return NextResponse.json({ ok: true });

  const name = oneLine(clean(body.name, 120));
  const email = oneLine(clean(body.email, 200));
  const company = oneLine(clean(body.company, 160));
  const role = clean(body.role, 40);
  const message = clean(body.message, 4000);

  const errors: Record<string, string> = {};
  if (!name) errors.name = "Add your name.";
  if (!/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]{2,}$/.test(email)) errors.email = "Add an email I can reply to.";
  if (!ROLES.has(role)) errors.role = "Pick a role.";
  if (message.length < 10) errors.message = "Tell me a bit about the role or project.";
  if (Object.keys(errors).length) return NextResponse.json({ errors }, { status: 422 });

  const key = process.env.RESEND_API_KEY;
  const to = process.env.CONTACT_TO_EMAIL;
  if (!key || !to) {
    // Not configured yet: the form falls back to opening the visitor's email app.
    return NextResponse.json({ error: "Email not configured" }, { status: 503 });
  }

  let res: Response;
  try {
    res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.CONTACT_FROM_EMAIL ?? "Portfolio <onboarding@resend.dev>",
      to: [to],
      reply_to: email,
      subject: `Portfolio brief: ${role} from ${name}${company ? ` (${company})` : ""}`,
      html: `<p><strong>${escapeHtml(name)}</strong> &lt;${escapeHtml(email)}&gt;${company ? `, ${escapeHtml(company)}` : ""}</p>
<p>Role: ${escapeHtml(role)}</p><p>${escapeHtml(message).replace(/\n/g, "<br>")}</p>`,
    }),
    signal: AbortSignal.timeout(8_000),
    });
  } catch {
    // Network error or timeout: answer in JSON so the form shows its error state.
    return NextResponse.json({ error: "Send failed" }, { status: 502 });
  }

  if (!res.ok) return NextResponse.json({ error: "Send failed" }, { status: 502 });
  return NextResponse.json({ ok: true });
}
