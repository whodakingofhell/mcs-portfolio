import { photos } from "@/content/home";

/** A photo of Chester, sharp at any size. */
export function Photo({ of, sizes, className }: { of: keyof typeof photos; sizes: string; className?: string }) {
  const p = photos[of];
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={`/me/${p.img}-400.webp`} srcSet={`/me/${p.img}-400.webp 400w, /me/${p.img}-${p.large}.webp ${p.large}w`} sizes={sizes} width={p.w} height={p.h} loading="lazy" decoding="async" alt={p.alt} className={className} />
  );
}
