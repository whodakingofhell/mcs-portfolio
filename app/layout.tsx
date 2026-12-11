import type { Metadata, Viewport } from "next";
import { Instrument_Sans, JetBrains_Mono } from "next/font/google";
import { site } from "@/content/site";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { LensProvider } from "@/components/lens/LensProvider";
import { Intro, introBootScript } from "@/components/intro/Intro";
import { themeBootScript } from "@/components/layout/ThemeToggle";
import { Analytics } from "@vercel/analytics/next";
import { StairWipe } from "@/components/studio/StairWipe";
import { Shortcuts } from "@/components/studio/Shortcuts";
import "./globals.css";

const instrumentSans = Instrument_Sans({
  subsets: ["latin"],
  variable: "--font-instrument-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: `${site.name}: Automation, Full-Stack, and UI/UX`,
    template: `%s | ${site.shortName}`,
  },
  description: site.description,
  authors: [{ name: site.name }],
  alternates: { canonical: "/" },
  verification: process.env.NEXT_PUBLIC_GSC_VERIFICATION
    ? { google: process.env.NEXT_PUBLIC_GSC_VERIFICATION }
    : undefined,
  twitter: { card: "summary_large_image", title: site.name, description: site.description },
  openGraph: {
    type: "website",
    title: site.name,
    description: site.description,
    url: "/",
    siteName: site.name,
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FAF6F1" },
    { media: "(prefers-color-scheme: dark)", color: "#120F0A" },
  ],
  colorScheme: "light dark",
};

const personJsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: site.name,
  url: site.url,
  image: `${site.url}/icon.png`,
  email: `mailto:${site.email}`,
  address: { "@type": "PostalAddress", addressCountry: "PH" },
  jobTitle: "Automation, Full-Stack, and UI/UX Developer",
  knowsAbout: ["Workflow automation", "n8n", "Make", "Zapier", "Next.js", "TypeScript", "PostgreSQL", "Prisma", "UI/UX design", "Figma"],
  sameAs: [site.github, site.linkedin].filter(Boolean),
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${instrumentSans.variable} ${jetbrainsMono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootScript }} />
        <script dangerouslySetInnerHTML={{ __html: introBootScript }} />
      </head>
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd).replace(/</g, "\\u003c") }}
        />
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-20 focus:bg-bg focus:px-3 focus:py-2 focus:text-sm"
        >
          Skip to content
        </a>
        <Intro />
        <StairWipe />
        <Shortcuts />
        <LensProvider>
          <SiteHeader />
          <main id="main">{children}</main>
          <SiteFooter />
        </LensProvider>
        <Analytics />
      </body>
    </html>
  );
}
