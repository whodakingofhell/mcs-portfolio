import { experience } from "@/content/experience";

export function AboutSection() {
  return (
    <section id="about" aria-labelledby="about-title" className="section">
      <div className="container-page grid gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
        <div className="grid content-start gap-5">
          <h2 id="about-title" className="reveal-up text-2xl font-semibold">
            I learned to build by watching where people get stuck.
          </h2>
          <p className="prose-measure text-ink-muted">
            Most of my career has been on the support side. I&apos;ve triaged tickets, reproduced bugs, and walked people
            through fixes. It&apos;s repetitive work, and it shows you exactly where a product or process breaks down.
          </p>
          <p className="prose-measure text-ink-muted">
            I started automating the parts of my own job that didn&apos;t need me, then kept going. Today I build with
            Next.js, TypeScript, PostgreSQL, and Prisma, wire up workflows in n8n, Make, and Zapier, and design
            interfaces in Figma. Support still shapes every decision: if a user or a teammate has to ask how something
            works, I treat that as a bug.
          </p>
        </div>

        <div className="grid content-start gap-6">
          <h3 className="text-xl font-semibold">Work history</h3>
          <ol className="border-t border-border">
            {experience.map((job) => (
              <li
                key={job.company}
                className="grid gap-2 border-b border-border py-6 md:grid-cols-[minmax(0,10rem)_minmax(0,1fr)] md:gap-8"
              >
                <p className="font-mono text-xs leading-6 text-ink-muted">{job.dates}</p>
                <div className="grid gap-2">
                  <p className="font-semibold text-ink">
                    {job.role}
                    <span className="font-normal text-ink-muted">
                      {" "}at {job.company}
                      {job.client ? ` (${job.client} account)` : ""}
                    </span>
                  </p>
                  <p className="text-ink-muted">{job.did}</p>
                  <p className="text-sm text-ink">What it taught me: {job.learned}</p>
                </div>
              </li>
            ))}
          </ol>
          <p className="prose-measure text-sm text-ink-muted">
            Each of these jobs gave me a list of problems. My projects are me working through that list.
          </p>
        </div>
      </div>
    </section>
  );
}
