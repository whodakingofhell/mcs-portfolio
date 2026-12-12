import type { Metadata } from "next";
import Link from "next/link";
import { IBM_Plex_Sans, IBM_Plex_Mono } from "next/font/google";
import "./leaddesk.css";

const sans = IBM_Plex_Sans({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--ld-font", display: "swap" });
const mono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["500"], variable: "--ld-mono", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Shadeline Lead Desk (concept demo)", template: "%s · Lead Desk concept" },
  description: "A concept missed-call text-back dashboard by Mark Chester Santos. Shadeline Air Co. is a made-up company and every lead is sample data.",
  robots: { index: false, follow: true },
};

export default function LeadDeskLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`ld ${sans.variable} ${mono.variable}`}>
      <p className="ld-banner">
        <b>Concept project.</b> Shadeline Air Co. is a made-up company and every lead, name and message here is sample data. Nothing is sent.{" "}
        <Link href="/lab/missed-lead-desk">How it was built →</Link>
      </p>
      <div id="ld-main">{children}</div>
    </div>
  );
}
