"use client";

import { useState } from "react";
import { faq, faqIntro } from "@/content/faq";
import { photos } from "@/content/home";
import { Photo } from "./Photo";
import { SectionHead } from "./Rise";

const FIRST = 5;

export function Faq() {
  const [all, setAll] = useState(false);
  return (
    <section id="questions" aria-labelledby="questions-title" className="sec on-dark sec-faq" data-tone="galaxy" data-galaxy="">
      <SectionHead id="questions-title" name={faqIntro.name} headline={faqIntro.headline} right />
      <div className="faq">
        {faq.map((f, i) => (
          <details key={f.q} name="faq" hidden={!all && i >= FIRST}>
            <summary data-sound="open"><h3>{f.q}</h3><i aria-hidden="true" /></summary>
            <p>{f.a}</p>
          </details>
        ))}
        {!all && <button type="button" className="btn-line" onClick={() => setAll(true)}>Show {faq.length - FIRST} more</button>}
      </div>
      <figure className="faq-photo">
        <Photo of="questions" sizes="(min-width: 30rem) 22rem, 78vw" />
        <figcaption>{photos.questions.note}</figcaption>
      </figure>
    </section>
  );
}
