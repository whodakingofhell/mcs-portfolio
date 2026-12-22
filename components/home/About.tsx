import { about } from "@/content/home";
import { SectionHead } from "./Rise";
import { Maker } from "./Maker";
import { PixelPortrait } from "./PixelPortrait";

export function About() {
  const [first, ...rest] = about.paras;
  return (
    <section id="about" aria-labelledby="about-title" className="sec on-light sec-about" data-tone="white">
      <SectionHead id="about-title" name={about.name} headline={about.headline} />
      <div className="about-grid">
        <PixelPortrait />
        <div className="about-copy">
          <p className="about-lead">{first}</p>
          <div className="about-cols">
            {rest.map((p) => <p key={p}>{p}</p>)}
          </div>
        </div>
      </div>
      <Maker />
    </section>
  );
}
