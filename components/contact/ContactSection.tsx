import { gmailCompose, site } from "@/content/site";
import { BriefForm } from "./BriefForm";
import { CopyEmail } from "./CopyEmail";

const resumes = [
  { label: "Automation", file: "mark-chester-santos-resume-automation.pdf" },
  { label: "Support / VA", file: "mark-chester-santos-resume-support.pdf" },
  { label: "Web dev", file: "mark-chester-santos-resume-webdev.pdf" },
  { label: "Design", file: "mark-chester-santos-resume-design.pdf" },
];

export function ContactSection() {
  return (
    <section id="contact" aria-labelledby="contact-title" className="section flash-smoke contact-notes">
      <ul className="note-cards" aria-label="Quick facts">
        <li className="note note-a">Based in the Philippines.</li>
        <li className="note note-b">Open to remote and local roles.</li>
        <li className="note note-c">Send the brief. I&apos;ll reply with how I&apos;d fix it.</li>
      </ul>
      <div className="container-page grid gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
        <div className="grid content-start gap-5">
          <h2 id="contact-title" className="reveal-up display-h2">
            Got a process that eats your week?
          </h2>
          <p className="prose-measure text-ink-muted">
            Send me the brief: four fields, about a minute. Tell me the role and what you need fixed, and I&apos;ll reply with how I&apos;d
            approach it. If you&apos;d rather skip the form, email me directly.
          </p>
          <ul className="grid gap-1 border-t border-border pt-4 text-sm">
            <li className="flex flex-wrap items-center gap-x-4">
              <span className="text-ink">{site.email}</span>
              <CopyEmail email={site.email} />
            </li>
            <li className="flex flex-wrap items-center gap-x-4">
              <a href={gmailCompose()} target="_blank" rel="noopener noreferrer" className="text-link tap">
                Open in Gmail
              </a>
              <a href={`mailto:${site.email}`} className="text-link tap">
                Use my email app
              </a>
            </li>
            <li className="flex flex-wrap items-center gap-x-4">
              <span className="text-ink-muted">Resume (PDF):</span>
              {resumes.map((r) => (
                <a key={r.file} href={`/resume/${r.file}`} className="text-link tap" download>
                  {r.label}
                </a>
              ))}
            </li>
            {site.linkedin && (
              <li><a href={site.linkedin} className="text-link tap">LinkedIn</a></li>
            )}
            {site.github && (
              <li><a href={site.github} className="text-link tap">GitHub</a></li>
            )}
          </ul>
        </div>
        <BriefForm />
      </div>
    </section>
  );
}
