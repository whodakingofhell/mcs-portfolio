import { maker } from "@/content/home";
import { Photo } from "./Photo";
import { PickLink } from "./PickLink";
import { Rise } from "./Rise";

/** Who made this site, with one photo off the clock. */
export function Maker() {
  return (
    <div className="maker">
      <Photo of="maker" sizes="(min-width: 60rem) 22rem, 70vw" className="maker-photo" />
      <div className="maker-copy">
        <Rise as="h3" className="display">{maker.headline}</Rise>
        <div>
          {maker.text.map((t) => <p key={t} className="about-lead">{t}</p>)}
          <PickLink pick={maker.pick}>{maker.action}</PickLink>
        </div>
      </div>
    </div>
  );
}
