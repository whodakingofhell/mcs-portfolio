import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MEDIA, mediaBySlug } from "@/content/media";
import { clip } from "@/lib/text";
import { ReelPlayer } from "@/components/motion/ReelPlayer";
import { StageRender } from "@/components/work/StageRender";

export const dynamicParams = false;
export function generateStaticParams() {
  return MEDIA.map((m) => ({ slug: m.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const m = mediaBySlug(slug);
  if (!m) return {};
  const still = m.image?.src ?? m.video?.poster ?? (m.themed ? `/3d/${m.themed}-light.jpg` : undefined);
  return {
    title: m.title,
    description: clip([m.caption, m.alt, `From ${m.home.label.toLowerCase()} on Mark Chester Santos's portfolio.`].filter(Boolean).map((t) => (/[.!?]$/.test(t) ? t : `${t}.`)).join(" ")),
    alternates: { canonical: `/watch/${m.slug}` },
    openGraph: still ? { images: [{ url: still }] } : undefined,
  };
}

/** One piece of media on its own page, full width, with where it lives on the site. */
export default async function WatchPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const m = mediaBySlug(slug);
  if (!m) notFound();
  const i = MEDIA.findIndex((x) => x.slug === m.slug);
  const prev = MEDIA[(i - 1 + MEDIA.length) % MEDIA.length];
  const next = MEDIA[(i + 1) % MEDIA.length];
  return (
    <div className="container-page grid gap-8 pt-14 pb-20 md:pt-20">
      <Link href={m.home.href} className="text-link tap w-fit text-sm">
        ← Back to {m.home.label.toLowerCase()}
      </Link>
      <h1 className="text-3xl font-semibold">{m.title}</h1>
      <div className={m.tall ? "watch-frame watch-tall" : "watch-frame"}>
        {m.video ? (
          <ReelPlayer reel={{ src: m.video.mp4, webm: m.video.webm, poster: m.video.poster, audio: m.video.audio, title: m.title, summary: m.alt, tools: [], label: m.caption }} />
        ) : m.themed ? (
          <StageRender name={m.themed} label={m.alt} caption={m.caption} />
        ) : m.image ? (
          <figure className="grid gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={m.image.src} srcSet={m.tall ? `${m.image.small} 390w, ${m.image.src} 780w` : `${m.image.small} 1080w, ${m.image.src} 1920w`} sizes={m.tall ? "24rem" : "(min-width: 72rem) 72rem, 100vw"} width={m.tall ? 780 : 1920} height={m.tall ? 1690 : 1080} alt={m.alt} className="block h-auto w-full rounded-sm border border-border" />
            <figcaption className="font-mono text-xs text-ink-muted">{m.caption}</figcaption>
          </figure>
        ) : null}
      </div>
      <p className="prose-measure text-ink-muted">{m.alt}.</p>
      <dl className="grid max-w-xl gap-0 border-y border-border text-sm">
        <div className="flex justify-between gap-4 py-3"><dt className="text-ink-muted">On the site</dt><dd><Link href={m.home.href} className="text-link">{m.home.label}</Link></dd></div>
      </dl>
      <nav aria-label="More media" className="flex flex-wrap justify-between gap-4 text-sm">
        <Link href={`/watch/${prev.slug}`} className="text-link tap">← {prev.title}</Link>
        <Link href={`/watch/${next.slug}`} className="text-link tap">{next.title} →</Link>
      </nav>
    </div>
  );
}
