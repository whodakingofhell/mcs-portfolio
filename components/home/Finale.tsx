import { contact } from "@/content/home";
import { gmailCompose, site } from "@/content/site";
import { BriefForm } from "@/components/contact/BriefForm";
import { CopyEmail } from "@/components/contact/CopyEmail";
import { SectionHead } from "./Rise";
import { Photo } from "./Photo";
import { Replay } from "./Replay";

export function Finale() {
  return (
    <section id="contact" aria-labelledby="contact-title" className="sec on-light sec-contact" data-tone="flare">
      <SectionHead id="contact-title" name={contact.name} headline={contact.headline} />
      <div className="letter-wrap">
        <BriefForm />
        <Photo of="contact" sizes="(min-width: 60rem) 24vw, 60vw" className="letter-photo" />
      </div>
      <div className="reach">
        <div>
          <p className="sec-name">{contact.text}</p>
          <a href={`mailto:${site.email}`} className="contact-mail text-link">{site.email}</a>
          <p className="contact-row">
            <CopyEmail email={site.email} />
            <a href={gmailCompose()} target="_blank" rel="noopener noreferrer" className="text-link tap">Open in Gmail</a>
          </p>
        </div>
        <div>
          <p className="sec-name">Resume, PDF</p>
          <p className="contact-row">
            {contact.resumes.map((r) => <a key={r.file} href={`/resume/${r.file}`} className="text-link tap" download>{r.label}</a>)}
          </p>
        </div>
      </div>
      <Replay />
    </section>
  );
}
