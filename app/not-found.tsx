import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/page/Page";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false, follow: true },
  alternates: { canonical: null },
};

/** Site-styled 404, so a dead link still lands somewhere useful. */
export default function NotFound() {
  return (
    <div className="container-page page">
      <PageHead back={{ href: "/", label: "Home" }} sky="eclipse" title="That page isn't here." lede="The link might be old, or I moved the page when I rebuilt the site.">
        <Link href="/#work" className="btn-primary">See the work</Link>
        <Link href="/lab" className="text-link tap">Play something in the Lab</Link>
      </PageHead>
    </div>
  );
}
