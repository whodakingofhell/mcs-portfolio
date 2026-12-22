import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { site } from "@/content/site";
import { pages } from "@/lib/markdown";
import { shareImage, shareSize } from "@/lib/share";

// Every share picture is made once, at build time. Anything else is a 404.
export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = () => pages.map((p) => ({ path: shareImage(p.path).split("/").slice(2) }));

const asset = (name: string) => readFile(join(process.cwd(), "lib/share", name));
const jpg = async (name: string) => `data:image/jpeg;base64,${(await asset(name)).toString("base64")}`;

export async function GET(_: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const file = `/share/${(await params).path.join("/")}`;
  const page = pages.find((p) => shareImage(p.path) === file);
  if (!page) return new Response("Not found", { status: 404 });
  const home = page.path === "/";
  const title = home ? site.shortName : page.title;
  const [galaxy, portrait, font] = await Promise.all([jpg("galaxy.jpg"), home ? jpg("portrait.jpg") : "", asset("display.ttf")]);
  const png = new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#000", color: "#fff", fontFamily: "Display" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={galaxy} alt="" width={1200} height={630} style={{ position: "absolute", left: home ? -330 : 0, top: 0 }} />
        <div style={{ position: "absolute", left: 0, top: 0, width: 1200, height: 630, background: "linear-gradient(to top, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.62) 45%, rgba(0,0,0,0) 75%)" }} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {home && <img src={portrait} alt="" width={470} height={630} style={{ position: "absolute", right: 0, top: 0 }} />}
        <div style={{ position: "absolute", left: 56, bottom: 52, width: home ? 640 : 1060, display: "flex", flexDirection: "column", gap: 22 }}>
          <div style={{ fontSize: title.length > 60 ? 76 : title.length > 34 ? 88 : 112, lineHeight: 0.98, letterSpacing: -4 }}>{title}</div>
          <div style={{ fontSize: 34, lineHeight: 1.2, letterSpacing: -0.6, color: "#d5dcdf" }}>{home ? `${site.role}, Philippines` : site.shortName}</div>
        </div>
      </div>
    ),
    { ...shareSize, fonts: [{ name: "Display", data: font, weight: 500, style: "normal" }] },
  );
  // JPEG keeps it small enough for WhatsApp and Messenger previews.
  const body = await sharp(Buffer.from(await png.arrayBuffer())).jpeg({ quality: 84, mozjpeg: true }).toBuffer();
  return new Response(new Uint8Array(body), { headers: { "Content-Type": "image/jpeg" } });
}
