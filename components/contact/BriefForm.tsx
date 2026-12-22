"use client";

import { useEffect, useId, useState } from "react";
import { gmailCompose, site } from "@/content/site";
import { briefRoles } from "@/content/contact";
import { end } from "@/content/home";

type Status = "idle" | "sending" | "sent" | "fallback" | "error";

export function BriefForm() {
  const id = useId();
  const [role, setRole] = useState<string>(briefRoles[0]);
  const [status, setStatus] = useState<Status>("idle");
  const [letter, setLetter] = useState(""); // the visitor's words as a ready Gmail link, kept for when our own sending fails
  const [errors, setErrors] = useState<Record<string, string>>({});

  // The "Hire me" cards pick the matching option on their way here.
  useEffect(() => {
    const on = (e: Event) => setRole((e as CustomEvent<string>).detail);
    // A task dropped into the black hole at the end arrives as the first line of the letter. Words already typed stay.
    const task = (e: Event) => {
      const box = document.getElementById(`${id}-msg`) as HTMLTextAreaElement | null;
      if (box && (!box.value || box.value.startsWith(end.brief))) box.value = `${end.brief} ${(e as CustomEvent<string>).detail}`;
    };
    window.addEventListener("mcs:pick", on);
    window.addEventListener("mcs:task", task);
    return () => { window.removeEventListener("mcs:pick", on); window.removeEventListener("mcs:task", task); };
  }, [id]);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form)) as Record<string, string>;
    const bodyText = `${data.message}\n\n${data.name}${data.company ? `, ${data.company}` : ""}\n${data.email}`;
    setLetter(gmailCompose(`Portfolio: ${role}`, bodyText));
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
        const found: Record<string, string> = (await res.json()).errors ?? {};
        setErrors(found);
        const first = ["name", "message", "email"].find((k) => found[k]);
        if (first) (form.elements.namedItem(first) as HTMLElement | null)?.focus();
        setStatus("idle");
        return;
      }
      if (res.status === 503) {
        // Email service unavailable. A link, because browsers block a tab that opens by itself after a wait.
        setStatus("fallback");
        return;
      }
      setStatus("error");
    } catch {
      setStatus("error");
    }
  }

  const bad = (k: string) => ({ "aria-invalid": !!errors[k], "aria-describedby": errors[k] ? `${id}-${k}-err` : undefined });
  const wrong = Object.entries(errors);

  if (status === "sent") {
    return (
      <div className="letter" role="status">
        <p>Got it. Thank you.</p>
        <p className="letter-quiet">I&apos;ll reply to the email you gave me.</p>
      </div>
    );
  }

  // The form is a letter with gaps in it. Every gap is a normal labelled field.
  return (
    <form onSubmit={onSubmit} noValidate className="letter">
      <p>
        Hi Chester, I&apos;m{" "}
        <label className="sr-only" htmlFor={`${id}-name`}>Your name</label>
        <input id={`${id}-name`} name="name" autoComplete="name" placeholder="your name" size={11} required {...bad("name")} />{" "}
        from{" "}
        <label className="sr-only" htmlFor={`${id}-company`}>Company (optional)</label>
        <input id={`${id}-company`} name="company" autoComplete="organization" placeholder="company, if any" size={15} />.
      </p>
      <fieldset>
        <legend>I&apos;m writing about</legend>
        {briefRoles.map((r) => (
          <label key={r} className="letter-pick">
            <input type="radio" name="role-choice" value={r} checked={role === r} onChange={() => setRole(r)} className="sr-only" />
            {r.toLowerCase()}
          </label>
        ))}
      </fieldset>
      <p>
        <label htmlFor={`${id}-msg`}>Here&apos;s what I need:</label>
        <textarea id={`${id}-msg`} name="message" rows={2} placeholder="the role or the problem, in a few lines" required {...bad("message")} />
      </p>
      <p>
        <label htmlFor={`${id}-email`}>Write back to me at</label>{" "}
        <input id={`${id}-email`} name="email" type="email" autoComplete="email" placeholder="your email" size={20} required {...bad("email")} />.
      </p>

      {/* Honeypot, hidden from people and screen readers */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor={`${id}-web`}>Website</label>
        <input id={`${id}-web`} name="website" tabIndex={-1} autoComplete="off" />
      </div>

      <div className="letter-end">
        <button type="submit" disabled={status === "sending"}>{status === "sending" ? "Sending" : "Send it"}</button>
        <div aria-live="polite">
          {wrong.map(([k, m]) => <p key={k} id={`${id}-${k}-err`} className="field-err">{m}</p>)}
          {status === "fallback" && (
            <p>
              Your letter is ready. <a href={letter} target="_blank" rel="noopener noreferrer" className="text-link">Send it with Gmail</a>, or write to <a href={`mailto:${site.email}`} className="text-link">{site.email}</a>.
            </p>
          )}
          {status === "error" && (
            <p>
              That didn&apos;t send.{" "}
              <a href={letter} target="_blank" rel="noopener noreferrer" className="text-link">Send the same letter with Gmail</a> instead.
            </p>
          )}
        </div>
      </div>
    </form>
  );
}
