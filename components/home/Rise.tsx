import { Title3D } from "./Title3D";

/** A heading whose words rise out of a mask when it comes into view. Plain readable text without JavaScript. */
export function Rise({ as: Tag = "h2", children, className = "", id, start = 0 }: { as?: "h1" | "h2" | "h3" | "p"; children: string; className?: string; id?: string; start?: number }) {
  const words = children.split(" ");
  return (
    <Tag id={id} className={`rise ${className}`}>
      {words.map((w, i) => (
        <span key={i}>
          <span className="w"><span style={{ "--i": start + i } as React.CSSProperties}>{w}</span></span>
          {i < words.length - 1 ? " " : ""}
        </span>
      ))}
    </Tag>
  );
}

/** Section opening: a line draws across, the section's name sits under it, then the headline stands up in 3D. */
export function SectionHead({ name, headline, id, right = false }: { name: string; headline: string; id: string; right?: boolean }) {
  return (
    <header className={`sec-head${right ? " sec-head-right" : ""}`}>
      <span className="rule" aria-hidden="true" />
      <p className="sec-name">{name}</p>
      <Title3D id={id}>{headline}</Title3D>
    </header>
  );
}
