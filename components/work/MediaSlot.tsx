import type { Project } from "@/lib/types";
import { LoopVideo } from "./LoopVideo";

interface MediaSlotProps {
  title: string;
  stack: string[];
  media?: Project["media"];
}

/**
 * Project media: a looping clip when one exists (public/work/<slug>/), otherwise a quiet title panel.
 */
export function MediaSlot({ title, stack, media }: MediaSlotProps) {
  if (media) {
    return (
      <figure className="grid gap-3">
        <LoopVideo {...media} />
        <figcaption className="font-mono text-xs text-ink-muted">{media.caption}</figcaption>
      </figure>
    );
  }
  return (
    <div className="grid aspect-[16/9] w-full content-between rounded-sm border border-border bg-surface p-6 md:p-10">
      <ul className="flex flex-wrap gap-2" aria-hidden="true">
        {stack.map((t) => (
          <li key={t} className="font-mono text-xs text-ink-muted">
            {t}
          </li>
        ))}
      </ul>
      <p aria-hidden="true" className="max-w-[18ch] text-2xl font-semibold text-ink-muted md:text-3xl">
        {title}
      </p>
    </div>
  );
}
