interface MediaSlotProps {
  title: string;
  stack: string[];
}

/**
 * Client slot for project screenshots or a screen recording.
 * Replace the inner panel with <Image> or <video poster> when the files exist:
 * public/work/<slug>/cover.webp
 */
export function MediaSlot({ title, stack }: MediaSlotProps) {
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
