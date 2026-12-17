"use client";

import { useEffect, useState } from "react";

const MANILA = "Asia/Manila";

/** Hour (0-23) in a timezone for a given instant. */
function hourIn(tz: string, at: Date) {
  return Number(new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", hourCycle: "h23" }).format(at));
}

function clock(tz: string | undefined, at: Date) {
  return new Intl.DateTimeFormat("en-US", { timeZone: tz, hour: "numeric", minute: "2-digit" }).format(at);
}

/**
 * MOCKUP: "How I work" strip. The time row is computed live from the visitor's clock, so it never states
 * hours that aren't true. The other two rows reuse claims already made elsewhere on the site.
 */
export function HowIWork() {
  const [now, setNow] = useState<Date | null>(null);
  const [tz, setTz] = useState<string>("");

  useEffect(() => {
    setTz(Intl.DateTimeFormat().resolvedOptions().timeZone);
    setNow(new Date());
    const t = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(t);
  }, []);

  const same = tz === MANILA;
  const diff = now ? hourIn(tz || MANILA, now) - hourIn(MANILA, now) : 0;
  const gap = ((diff + 36) % 24) - 12; // -12..11, visitor minus Manila

  return (
    <section id="how" aria-labelledby="how-title" className="section">
      <div className="container-page grid gap-10">
        <div className="grid gap-3">
          <h2 id="how-title" className="reveal-up display-h2">
            How working with me goes
          </h2>
          <p className="prose-measure text-ink-muted">Three things people usually ask before the first call.</p>
        </div>
        <ol className="how-rows border-t border-border">
          <li className="how-row">
            <span className="font-mono text-xs text-ink-muted">01</span>
            <span className="text-lg font-semibold text-ink">Where and when</span>
            <span className="text-ink-muted" aria-live="polite">
              {now ? (
                same ? (
                  <>It&apos;s {clock(MANILA, now)} for both of us. I&apos;m in the Philippines too.</>
                ) : (
                  <>
                    It&apos;s <span className="how-clock">{clock(MANILA, now)}</span> in Manila and{" "}
                    <span className="how-clock">{clock(undefined, now)}</span> where you are, so I&apos;m{" "}
                    {gap === 0 ? "on your clock" : `${Math.abs(gap)} hour${Math.abs(gap) === 1 ? "" : "s"} ${gap > 0 ? "behind" : "ahead of"} you`}.
                    Remote work across timezones is what I&apos;m set up for.
                  </>
                )
              ) : (
                <>Based in the Philippines (UTC+8). Open to remote and local roles.</>
              )}
            </span>
          </li>
          <li className="how-row">
            <span className="font-mono text-xs text-ink-muted">02</span>
            <span className="text-lg font-semibold text-ink">How it starts</span>
            <span className="text-ink-muted">
              You send a short brief. I reply with how I&apos;d approach it before anyone books a call.
            </span>
          </li>
          <li className="how-row">
            <span className="font-mono text-xs text-ink-muted">03</span>
            <span className="text-lg font-semibold text-ink">What you can check</span>
            <span className="text-ink-muted">
              Every project here has a write-up, and most have a demo you can open. That&apos;s the standard I&apos;d hold
              your work to.
            </span>
          </li>
        </ol>
      </div>
    </section>
  );
}
