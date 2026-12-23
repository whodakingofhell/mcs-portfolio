# Step 1: makes a throwaway page, /still, that draws one planet alone with the site's own shaders.
# Run from the repo root in a copy you will not commit, then: npx next dev -p 3102
import os

s = open("components/orrery/scene.ts").read()
for a, b in [
    ("const p = planets[i], v: View = tall ? p.tall : p.wide,", "const p = planets[i], v: View = (window as any).VIEWO,"),
    ("gl.drawArrays(gl.POINTS, 0, stars.count);", ""),
    ("gl.drawArrays(gl.TRIANGLE_STRIP, 0, ribbon.count);", ""),
    ("for (const { n } of all) {", "for (const { n } of all) { if (n !== stop) continue;"),
    ("const u = ball.u, tl = pl.tilt * rad, v: V = pl.sun as V;", "const u = ball.u, tl = pl.tilt * rad, v: V = (window as any).SUNO;"),
]:
    assert a in s, a
    s = s.replace(a, b)
open("components/orrery/still.ts", "w").write("// @ts-nocheck\n" + s)
os.makedirs("app/still", exist_ok=True)
open("app/still/page.tsx", "w").write('''"use client";
import { useEffect } from "react";
import { mountOrrery } from "@/components/orrery/still";
import { pace, planets } from "@/content/orrery";
export default function Still() {
  useEffect(() => {
    const q = new URLSearchParams(location.search), n = (k: string, d: number) => Number(q.get(k) ?? d), i = planets.findIndex((p) => p.id === q.get("id"));
    Object.assign(window, { VIEWO: { az: n("az", -30), el: n("el", 8), d: n("d", 3.56), at: [0, 0], roll: n("roll", 0) }, SUNO: [n("sx", 0.7), n("sy", 0.5), n("sz", 0.3)] });
    const c = document.querySelector("canvas#s") as HTMLCanvasElement;
    mountOrrery(c, c.parentElement!, () => ({ at: pace.hero + pace.stop * (i + 0.4), rest: false, hidden: false }), () => {}, () => {});
  }, []);
  return <div style={{ position: "fixed", inset: 0, zIndex: 9999, background: "#000" }}><canvas id="s" style={{ width: "100%", height: "100%" }} /></div>;
}''')
