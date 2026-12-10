import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false, follow: true },
  alternates: { canonical: null },
};

/** Site-styled 404, so a dead link still lands somewhere useful. */
export default function NotFound() {
  return (
    <div className="container-page grid gap-6 pt-20 pb-28 md:pt-28">
      <p className="font-mono text-sm text-ink-muted">404</p>
      <h1 className="text-4xl font-semibold">That page isn&apos;t here.</h1>
      <p className="prose-measure text-ink-muted">
        The link might be old, or I moved the page when I rebuilt the site. These will get you back on track.
      </p>
      <ul className="grid max-w-xl border-y border-border text-sm">
        <li className="border-b border-border py-3"><Link href="/" className="text-link tap">Home: work, about and contact</Link></li>
        <li className="border-b border-border py-3"><Link href="/#work" className="text-link tap">Project teardowns</Link></li>
        <li className="border-b border-border py-3"><Link href="/design" className="text-link tap">Design gallery</Link></li>
        <li className="py-3"><Link href="/motion" className="text-link tap">Motion studies</Link></li>
      </ul>
    </div>
  );
}
