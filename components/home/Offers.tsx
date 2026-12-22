import { offers } from "@/content/home";
import { SectionHead } from "./Rise";
import { StarLoop } from "./StarLoop";
import { PickLink } from "./PickLink";

export function Offers() {
  return (
    <section id="hire" aria-labelledby="hire-title" className="sec on-dark sec-offers" data-tone="black">
      <SectionHead id="hire-title" name={offers.name} headline={offers.headline} right />
      <div className="offers">
        {offers.cards.map((c) => (
          <article key={c.id} className="offer" aria-labelledby={`offer-${c.id}`}>
            <StarLoop name={c.loop} />
            <h3 id={`offer-${c.id}`} className="display-2">{c.title}</h3>
            <div>
              <p>{c.text}</p>
              <ul>{c.points.map((p) => <li key={p}>{p}</li>)}</ul>
              <PickLink pick={c.pick}>{c.action}</PickLink>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
