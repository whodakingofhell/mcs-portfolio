"use client";

import { useEffect, useId, useState } from "react";
import { useLens } from "@/components/lens/LensProvider";
import { gmailCompose, site } from "@/content/site";
import type { LensId } from "@/lib/types";

const roles = ["Automation & AI", "Full-Stack Dev", "UI/UX & Graphics", "Not sure yet"] as const;
const roleForLens: Record<LensId, (typeof roles)[number]> = {
  all: "Not sure yet",
  automation: "Automation & AI",
  fullstack: "Full-Stack Dev",
  design: "UI/UX & Graphics",
};

type Status = "idle" | "sending" | "sent" | "fallback" | "error";

export function BriefForm() {
  const id = useId();
  const { lens } = useLens();
  const [role, setRole] = useState<string>(roleForLens[lens]);
  const [status, setStatus] = useState<Status>("idle");
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => setRole(roleForLens[lens]), [lens]);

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
        window.open(gmailCompose(`Brief: ${role} role`, bodyText), "_blank", "noopener,noreferrer");
        setStatus("fallback");
        return;
      }
      setStatus("error");
    } catch {
      setStatus("error");
    }
  }

  const input = "w-full rounded-sm border border-border bg-bg px-3 py-3 text-base text-ink hover:border-ink-muted";
  const label = "text-sm font-medium text-ink";
  const err = (k: string) =>
    errors[k] ? (
      <p id={`${id}-${k}-err`} className="text-sm text-accent">
        {errors[k]}
      </p>
    ) : null;

  if (status === "sent") {
    return (
      <div className="grid gap-2 border-t border-border pt-6" role="status">
        <p className="text-xl font-semibold">Got it. Thanks for the brief.</p>
        <p className="text-ink-muted">I&apos;ll reply to the email you gave me.</p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-5">
      <fieldset className="grid gap-2">
        <legend className={`${label} mb-2`}>Role you&apos;re hiring for</legend>
        <div className="lens-options">
          {roles.map((r) => (
            <label key={r} className="lens-option">
              <input type="radio" name="role-choice" value={r} checked={role === r} onChange={() => setRole(r)} className="sr-only" />
              {r}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="grid gap-1.5">
          <label htmlFor={`${id}-name`} className={label}>Your name</label>
          <input id={`${id}-name`} name="name" autoComplete="name" required className={input}
            aria-invalid={!!errors.name} aria-describedby={errors.name ? `${id}-name-err` : undefined} />
          {err("name")}
        </div>
        <div className="grid gap-1.5">
          <label htmlFor={`${id}-email`} className={label}>Work email</label>
          <input id={`${id}-email`} name="email" type="email" autoComplete="email" required className={input}
            aria-invalid={!!errors.email} aria-describedby={errors.email ? `${id}-email-err` : undefined} />
          {err("email")}
        </div>
      </div>

      <div className="grid gap-1.5">
        <label htmlFor={`${id}-company`} className={label}>Company (optional)</label>
        <input id={`${id}-company`} name="company" autoComplete="organization" className={input} />
      </div>

      <div className="grid gap-1.5">
        <label htmlFor={`${id}-msg`} className={label}>The role or problem, in a few lines</label>
        <textarea id={`${id}-msg`} name="message" rows={4} required className={input}
          aria-invalid={!!errors.message} aria-describedby={errors.message ? `${id}-message-err` : undefined} />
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
              <a href={gmailCompose(`Brief: ${role} role`)} target="_blank" rel="noopener noreferrer" className="text-link">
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
