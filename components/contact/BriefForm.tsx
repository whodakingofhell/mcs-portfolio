"use client";

import { useEffect, useId, useState } from "react";
import { gmailCompose } from "@/content/site";
import { briefRoles } from "@/content/contact";

type Status = "idle" | "sending" | "sent" | "fallback" | "error";

export function BriefForm() {
  const id = useId();
  const [role, setRole] = useState<string>(briefRoles[0]);
  const [status, setStatus] = useState<Status>("idle");
  const [errors, setErrors] = useState<Record<string, string>>({});

  // The "Hire me" cards pick the matching option on their way here.
  useEffect(() => {
    const on = (e: Event) => setRole((e as CustomEvent<string>).detail);
    window.addEventListener("mcs:pick", on);
    return () => window.removeEventListener("mcs:pick", on);
  }, []);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form)) as Record<string, string>;
    setStatus("sending");
    setErrors({});
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, role }),
      });
      if (res.ok) {
        setStatus("sent");
        window.dispatchEvent(new CustomEvent("mcs:sound", { detail: "success" }));
        form.reset();
        return;
      }
      if (res.status === 422) {
        setErrors((await res.json()).errors ?? {});
        setStatus("idle");
        return;
      }
      if (res.status === 503) {
        // Email service unavailable: open Gmail compose with the brief filled in.
        const bodyText = `${data.message}\n\n${data.name}${data.company ? `, ${data.company}` : ""}\n${data.email}`;
        window.open(gmailCompose(`Portfolio: ${role}`, bodyText), "_blank", "noopener,noreferrer");
        setStatus("fallback");
        return;
      }
      setStatus("error");
    } catch {
      setStatus("error");
    }
  }

  const err = (k: string) => (errors[k] ? <p id={`${id}-${k}-err`} className="field-err">{errors[k]}</p> : null);

  if (status === "sent") {
    return (
      <div className="grid content-start gap-2" role="status">
        <p className="display-2">Got it. Thank you.</p>
        <p className="text-ink-muted">I&apos;ll reply to the email you gave me.</p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="grid content-start gap-7">
      <fieldset>
        <legend className="legend mb-2">What is this about?</legend>
        <div className="picks">
          {briefRoles.map((r) => (
            <label key={r} className="pick">
              <input type="radio" name="role-choice" value={r} checked={role === r} onChange={() => setRole(r)} className="sr-only" />
              {r}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-7 sm:grid-cols-2">
        <div className="field">
          <label htmlFor={`${id}-name`}>Your name</label>
          <input id={`${id}-name`} name="name" autoComplete="name" required aria-invalid={!!errors.name} aria-describedby={errors.name ? `${id}-name-err` : undefined} />
          {err("name")}
        </div>
        <div className="field">
          <label htmlFor={`${id}-email`}>Email</label>
          <input id={`${id}-email`} name="email" type="email" autoComplete="email" required aria-invalid={!!errors.email} aria-describedby={errors.email ? `${id}-email-err` : undefined} />
          {err("email")}
        </div>
      </div>
      <div className="field">
        <label htmlFor={`${id}-company`}>Company (optional)</label>
        <input id={`${id}-company`} name="company" autoComplete="organization" />
      </div>
      <div className="field">
        <label htmlFor={`${id}-msg`}>The role or the problem, in a few lines</label>
        <textarea id={`${id}-msg`} name="message" rows={4} required aria-invalid={!!errors.message} aria-describedby={errors.message ? `${id}-message-err` : undefined} />
        {err("message")}
      </div>

      {/* Honeypot, hidden from people and screen readers */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor={`${id}-web`}>Website</label>
        <input id={`${id}-web`} name="website" tabIndex={-1} autoComplete="off" />
      </div>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <button type="submit" className="btn-primary" disabled={status === "sending"}>
          {status === "sending" ? "Sending…" : "Send the brief"}
        </button>
        <p className="text-sm text-ink-muted" aria-live="polite">
          {status === "fallback" && "Gmail should open in a new tab with your brief filled in."}
          {status === "error" && (
            <>
              That didn&apos;t send.{" "}
              <a href={gmailCompose(`Portfolio: ${role}`)} target="_blank" rel="noopener noreferrer" className="text-link">
                Email me through Gmail
              </a>{" "}
              instead.
            </>
          )}
        </p>
      </div>
    </form>
  );
}
