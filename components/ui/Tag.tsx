interface TagProps {
  children: React.ReactNode;
  active?: boolean;
}

/** Mono stack label. Hairline border, no fill unless active. */
export function Tag({ children, active = false }: TagProps) {
  return (
    <span
      className={[
        "inline-flex items-center rounded-sm border px-2 py-0.5 font-mono text-xs",
        active ? "border-accent text-accent" : "border-border text-ink-muted",
      ].join(" ")}
    >
      {children}
    </span>
  );
}
