import { maker } from "@/content/home";
import { PickLink } from "./PickLink";
import { Rise } from "./Rise";

/** Who made this, in four prints. They start as one pile and deal themselves out as you scroll. */
export function Maker() {
  return (
    <div className="maker">
      <div className="maker-copy">
        <Rise as="h3" className="display">{maker.headline}</Rise>
        <div>
          {maker.text.map((t) => <p key={t} className="about-lead">{t}</p>)}
          <PickLink pick={maker.pick}>{maker.action}</PickLink>
        </div>
      </div>
      <ul className="prints">
        {maker.prints.map((p, i) => (
          <li key={p.img} style={{ "--i": i } as React.CSSProperties}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/me/${p.img}-400.webp`} srcSet={`/me/${p.img}-400.webp 400w, /me/${p.img}-${p.large}.webp ${p.large}w`} sizes="(min-width: 60rem) 23vw, 45vw" width={p.w} height={p.h} loading="lazy" decoding="async" alt={p.alt} />
          </li>
        ))}
      </ul>
      <p className="maker-note">{maker.note}</p>
    </div>
  );
}
