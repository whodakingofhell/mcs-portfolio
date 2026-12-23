/** A heading whose letters titles.ts redraws in 3D. The words stay in the page, and stay visible if the scene can't run. */
export function Title3D({ as: Tag = "h2", id, className = "display", children }: { as?: "h2" | "h3" | "p"; id?: string; className?: string; children: string }) {
  return (
    <Tag id={id} className={`t3 ${className}`} data-letters="" aria-hidden={Tag === "p" || undefined}>
      <span className="t3-text">{children}</span>
      <canvas aria-hidden="true" />
    </Tag>
  );
}
