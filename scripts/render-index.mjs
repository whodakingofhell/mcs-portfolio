// Run with node scripts/render-index.mjs. Orthographic portraits from the same
// surface and ring maps as the opening. Downsample before shipping one atlas.
import sharp from "sharp";
const dir = "public/orrery/";
const bodies = [
  ["saturn", 24, 0], ["mars", 25, .24], ["earth", 8, .32],
  ["moon", 6, .06], ["mercury", 2, .17], ["neptune", 28, .1], ["jupiter", 3, .38],
];
const size = 384, atlas = Buffer.alloc(size * size * bodies.length * 4);
async function map(file) {
  const { data, info: { width, height } } = await sharp(dir + file).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  return (u, v, channel) => data[3 * (Math.min(height - 1, Math.floor(v * height)) * width +
    Math.floor((u - Math.floor(u)) * width)) + channel] / 255;
}
const ring = await map("rings-v1.webp"), clouds = await map("earth-air-1k-v1.webp");
for (const [i, [name, tilt, turn]] of bodies.entries()) {
  const surface = await map(name + "-1k-v1.webp");
  const a = tilt * Math.PI / 180, cs = Math.cos(a), sn = Math.sin(a);
  const scale = size * (i === 0 ? .22 : i === 3 || i === 4 ? .31 : i === 6 ? .44 : .39);
  for (let row = 0; row < size; row++) for (let col = 0; col < size; col++) {
    const x = (col + .5 - size / 2) / scale, y = (size / 2 - row - .5) / scale;
    const u = x * cs - y * sn, v = x * sn + y * cs;
    const r2 = x*x + y*y, z = Math.sqrt(Math.max(0, 1 - r2));
    const pixel = ((i * size + row) * size + col) * 4;
    if (r2 <= 1) {
      const lon = .5 + Math.atan2(u, z) / (2 * Math.PI) + turn;
      const lat = .5 - Math.asin(v) / Math.PI;
      const light = -.76*x + .45*y + .47*z;
      const diffuse = Math.pow(.012 + Math.max(0, light), .48);
      const air = name === "earth" ? clouds(lon, lat, 1) * .85 : 0;
      for (let c = 0; c < 3; c++) {
        const base = surface(lon, lat, c) * (1-air) + air;
        const limb = name === "earth" ? [30,100,180][c] * (1-z)**3 * Math.max(0, light) : 0;
        atlas[pixel+c] = Math.min(255, Math.round(267 * base * diffuse + limb));
      }
      atlas[pixel+3] = 255;
    }
    if (name !== "saturn") continue;
    // Intersect the view ray with the inclined ring plane, then test the
    // ray toward the sun for occlusion by Saturn.
    const depth = -v * 3.4, radius = Math.hypot(u, v, depth);
    if (radius <= 1.11 || radius >= 2.345 || (r2 < 1 && depth < z)) continue;
    const toward = -.76*x + .45*y + .47*depth;
    const shadow = toward < 0 && radius*radius - toward*toward < 1;
    const opacity = ring((radius - 1.11) / 1.235, .5, 0);
    const behind = atlas[pixel+3] / 255 * (1-opacity), alpha = opacity + behind;
    if (!alpha) continue;
    for (let c = 0; c < 3; c++) {
      const lit = [245,218,176][c] * (shadow ? .15 : .94);
      atlas[pixel+c] = Math.round((lit * opacity + behind * atlas[pixel+c]) / alpha);
    }
    atlas[pixel+3] = Math.round(255*alpha);
  }
}
await sharp(atlas, { raw: { width: size, height: size * bodies.length, channels: 4 } })
  .resize(144).webp({ quality: 94 }).toFile(dir + "index.webp");
