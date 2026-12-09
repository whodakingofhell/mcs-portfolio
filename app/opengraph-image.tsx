import { ImageResponse } from "next/og";
import { site } from "@/content/site";

export const alt = `${site.name}: automation, full-stack, and UI/UX work`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OgImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "#FAF9F6",
          color: "#141413",
          borderBottom: "12px solid #1E40AF",
        }}
      >
        <div style={{ fontSize: 28, color: "#575550", fontFamily: "monospace" }}>{site.availability}</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ fontSize: 76, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2 }}>{site.name}</div>
          <div style={{ fontSize: 36, color: "#575550" }}>Automation & AI. Full-stack apps. UI/UX and graphics.</div>
        </div>
      </div>
    ),
    size,
  );
}
