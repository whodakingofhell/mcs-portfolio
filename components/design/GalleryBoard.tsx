"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { GALLERY_FILTERS, type GalleryItem } from "@/content/gallery";
import { StageRender } from "@/components/work/StageRender";
import { Tilt } from "./Tilt";
import { LoopClip } from "./LoopClip";

const ui = (name: string, suffix = "") => `/design/ui/${name}${suffix}`;

/** A screen capture, light and dark when the piece has both. */
function ShotImg({ name, themed, alt, className, sizes, w = 1920, h = 1080 }: { name: string; themed?: boolean; alt: string; className: string; sizes: string; w?: number; h?: number }) {
  const one = (variant: string, extra = "") => (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      key={variant}
      src={ui(name, `${variant}.webp`)}
      srcSet={`${ui(name, `${variant}-sm.webp`)} ${Math.round(w / 2)}w, ${ui(name, `${variant}.webp`)} ${w}w`}
      sizes={sizes}
      width={w}
      height={h}
      alt={alt}
      loading="lazy"
      decoding="async"
      className={`${className} ${extra}`}
    />
  );
  return themed ? <>{one("-light", "only-light")}{one("-dark", "only-dark")}</> : one("");
}

/** Wide 360 render that pans with the pointer, and drifts on its own otherwise. */
function Pano({ name, alt }: { name: string; alt: string }) {
  const track = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const t = track.current;
    const stage = t?.parentElement;
    if (!t || !stage) return;
    const fit = () => t.style.setProperty("--travel", `${Math.max(0, t.offsetWidth - stage.offsetWidth)}px`);
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(stage);
    ro.observe(t);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={track} className="gx-pano-track">
      <ShotImg name={name} alt={alt} className="gx-pano-img" sizes="(min-width: 64rem) 72rem, 100vw" w={3072} h={938} />
    </div>
  );
}

function Stage({ item, wide }: { item: GalleryItem; wide: boolean }) {
  const sizes = wide ? "(min-width: 64rem) 66vw, 100vw" : "(min-width: 64rem) 30vw, (min-width: 40rem) 48vw, 100vw";
  if (item.render) {
    return (
      <Tilt className="gx-stage gx-media" max={4}>
        <div className="gx-obj">
          <StageRender name={item.render} label={item.label} caption={item.caption} plain={item.plain} />
        </div>
      </Tilt>
    );
  }
  if (item.clip && !item.clip.phone) {
    return (
      <Tilt className="gx-stage gx-media" max={4}>
        <div className="gx-obj">
          <StageRender clip={item.clip} label={item.label} caption={item.caption} plain />
        </div>
      </Tilt>
    );
  }
  if (item.image) {
    return (
      <Tilt className="gx-stage gx-media" max={4}>
        <figure className="gx-obj grid gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/design/${item.image}-light.jpg`} alt={item.label} width={800} height={600} loading="lazy" className="only-light block aspect-[4/3] h-auto w-full object-cover" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/design/${item.image}-dark.jpg`} alt={item.label} width={800} height={600} loading="lazy" className="only-dark block aspect-[4/3] h-auto w-full object-cover" />
          <figcaption className="font-mono text-xs text-ink-muted">{item.caption}</figcaption>
        </figure>
      </Tilt>
    );
  }
  const frame = item.clip ? "phone" : item.shot!.frame;
  return (
    <figure className="grid gap-2">
      <Tilt className={`gx-stage gx-${frame}`} max={frame === "pano" ? 3 : 10}>
        {frame === "pano" ? (
          <Pano name={item.shot!.name} alt={item.label} />
        ) : (
          <div className="gx-float">
            <div className="gx-obj">
              {frame === "desktop" ? (
                <div className="gx-desk">
                  <span className="gx-bar" aria-hidden="true" />
                  <ShotImg name={item.shot!.name} themed={item.shot!.themed} alt={item.label} className="gx-screen" sizes={sizes} />
                </div>
              ) : (
                <div className="gx-handset">
                  {item.clip ? (
                    <LoopClip clip={item.clip} label={item.label} className="gx-screen" />
                  ) : (
                    <ShotImg name={item.shot!.name} themed={item.shot!.themed} alt={item.label} className="gx-screen" sizes="(min-width: 40rem) 14rem, 50vw" w={780} h={1690} />
                  )}
                </div>
              )}
            </div>
          </div>
        )}
        <span className="gx-glare" aria-hidden="true" />
      </Tilt>
      <figcaption className="font-mono text-xs text-ink-muted">{item.caption}</figcaption>
    </figure>
  );
}

/** Hairline gallery. The last cell stretches across any empty columns, so no row is left with a hole. */
export function GalleryBoard({ items, filters = false }: { items: GalleryItem[]; filters?: boolean }) {
  const [active, setActive] = useState(0);
  const kinds = GALLERY_FILTERS[active].kinds;
  const shown = kinds.length ? items.filter((i) => kinds.includes(i.kind)) : items;
  const options = GALLERY_FILTERS.filter((f) => !f.kinds.length || items.some((i) => f.kinds.includes(i.kind)));

  return (
    <div className="grid gap-6">
      {filters && (
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <div role="group" aria-label="Filter design work" className="flex flex-wrap gap-2">
            {options.map((f) => {
              const i = GALLERY_FILTERS.indexOf(f);
              return (
                <button key={f.label} type="button" aria-pressed={active === i} onClick={() => setActive(i)} className="gx-chip tap text-sm">
                  {f.label}
                </button>
              );
            })}
          </div>
          <p aria-live="polite" className="font-mono text-xs text-ink-muted">
            {shown.length} {shown.length === 1 ? "piece" : "pieces"}
          </p>
        </div>
      )}
      <ul className="gx">
        {shown.map((item, n) => {
          const last = n === shown.length - 1;
          const wide = last && (shown.length % 3 !== 0 || shown.length % 2 !== 0);
          return (
            <li key={item.slug} id={item.slug} className="gx-cell scroll-mt-24">
              <Stage item={item} wide={wide} />
              <div className="flex items-baseline justify-between gap-4">
                <p className="font-semibold text-ink">{item.title}</p>
                <p className="shrink-0 font-mono text-xs text-ink-muted">{item.tools.join(", ")}</p>
              </div>
              <Link href={`/watch/design-${item.slug}`} className="text-link tap w-fit text-sm">
                Open on its own page
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
