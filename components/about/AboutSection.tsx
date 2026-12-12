export function AboutSection() {
  return (
    <section id="about" aria-labelledby="about-title" className="section">
      <div className="container-page grid gap-12">
        <div className="grid content-start gap-5">
          <h2 id="about-title" className="reveal-up display-h2">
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
      </div>
    </section>
  );
}
