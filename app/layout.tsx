import type { Metadata, Viewport } from "next";
import { Instrument_Sans, JetBrains_Mono } from "next/font/google";
import { site } from "@/content/site";
import { JsonLd, pageMeta, personLd } from "@/lib/seo";
import { SiteBar } from "@/components/layout/SiteBar";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteAnalytics } from "@/components/layout/SiteAnalytics";
import { Shortcuts } from "@/components/layout/Shortcuts";
import { Reveals } from "@/components/layout/Reveals";
import { ChromeGate, DemoBackGate } from "@/components/layout/ChromeGate";
import { ScrollToTop } from "@/components/layout/ScrollToTop";
import { SoundLayer } from "@/components/sound/SoundLayer";
import "./globals.css";
import "@/components/preview/wireframe.css";
import "@/components/layout/chrome.css";

const instrumentSans = Instrument_Sans({
  subsets: ["latin"],
  variable: "--font-instrument-sans",
  axes: ["wdth"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

const home = `${site.shortName}: AI automation and full-stack developer`;

export const metadata: Metadata = {
  ...pageMeta("/", home, site.description),
  metadataBase: new URL(site.url),
  title: { default: home, template: `%s | ${site.shortName}` },
  authors: [{ name: site.name, url: site.url }],
  // Search Console (URL-prefix property https://mcs-portfolio.vercel.app/). The token is public by design.
  verification: { google: process.env.NEXT_PUBLIC_GSC_VERIFICATION ?? "YcaeUuoo-kEFDwEuasEwqpO5Ihl06qTV3i_UCVUo3NI" },
};

/** Runs in <head> before paint. data-theme tells the scenes that scripts work; .motion arms the reveals and is dropped if the page never starts. */
const boot = `document.documentElement.dataset.theme="dark";if(new URLSearchParams(location.search).has("wireframe"))document.documentElement.dataset.wireframe="";if(!matchMedia("(prefers-reduced-motion: reduce)").matches){document.documentElement.classList.add("motion");setTimeout(function(){window.mcsLive||document.documentElement.classList.remove("motion")},6000)}`;

export const viewport: Viewport = {
  themeColor: "#000000",
  colorScheme: "dark",
};

/** Same facts on every page: who this is, and that the site is theirs. */
const siteLd = {
  "@context": "https://schema.org",
  "@graph": [
    personLd,
    { "@type": "WebSite", "@id": `${site.url}/#website`, url: `${site.url}/`, name: site.shortName, description: site.description, inLanguage: "en", publisher: { "@id": personLd["@id"] } },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${instrumentSans.variable} ${jetbrainsMono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: boot }} />
      </head>
      <body>
        <JsonLd data={siteLd} />
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:bg-bg focus:px-3 focus:py-2 focus:text-sm"
        >
          Skip to content
        </a>
        <a className="wireframe-exit" href="/">Exit wireframe</a>
        <ScrollToTop />
        <Reveals />
        <ChromeGate>
          <Shortcuts />
          <SoundLayer />
          <SiteBar />
        </ChromeGate>
        <main id="main">{children}</main>
        <DemoBackGate />
        <ChromeGate>
          <SiteFooter />
        </ChromeGate>
        <SiteAnalytics />
      </body>
    </html>
  );
}
