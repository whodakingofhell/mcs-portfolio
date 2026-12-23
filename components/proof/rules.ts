/** The rules the visitor tries to break. They really run: nothing here is a recording. */

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const hex = (b: ArrayBuffer) => Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, "0")).join("");

/** Two tills sell the last item at the same moment. With the lock, the second one waits for the first and then reads a count that is already right. */
export async function sellTwice(locked: boolean) {
  let count = 1, queue = Promise.resolve();
  const sold: (0 | 1)[] = [];
  const sale = async (till: 0 | 1) => {
    const left = count; // read
    await wait(2 + Math.random() * 3); // the payment takes a moment
    if (left < 1) return;
    count = left - 1; // write
    sold.push(till);
  };
  const till = async (id: 0 | 1) => {
    await wait(Math.random() * 6);
    if (!locked) return sale(id);
    const turn = queue.then(() => sale(id));
    queue = turn;
    return turn;
  };
  await Promise.all(Math.random() < 0.5 ? [till(0), till(1)] : [till(1), till(0)]); // neither till is always first
  return { sold, count };
}

/** Every seal covers its own line and the seal before it. */
export async function seal(lines: readonly string[]) {
  const seals: string[] = [];
  for (const line of lines) seals.push(hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${seals.at(-1) ?? ""}\n${line}`))));
  return seals;
}
/** Index of the first line that no longer fits its seal, or -1. */
export async function firstBroken(lines: readonly string[], seals: readonly string[]) {
  const now = await seal(lines);
  return now.findIndex((s, i) => s !== seals[i]);
}

export type Slot = readonly [start: number, minutes: number];
export const opens = 9 * 60, closes = 18 * 60;
/** Why a time can't be booked: past closing, or the booking it runs into. */
export function clash([start, minutes]: Slot, taken: readonly Slot[]): "hours" | number | null {
  if (start < opens || start + minutes > closes) return "hours";
  const i = taken.findIndex(([s, m]) => start < s + m && s < start + minutes);
  return i < 0 ? null : i;
}

/** What a file really is, from its first bytes. */
export function readsAs(b: Uint8Array): { what: string; photo: boolean } {
  const is = (at: number, ...v: number[]) => v.every((x, i) => b[at + i] === x);
  if (is(0, 0xff, 0xd8, 0xff)) return { what: "a JPEG photo", photo: true };
  if (is(0, 0x89, 0x50, 0x4e, 0x47)) return { what: "a PNG picture", photo: true };
  if (is(0, 0x52, 0x49, 0x46, 0x46) && is(8, 0x57, 0x45, 0x42, 0x50)) return { what: "a WebP picture", photo: true };
  if (is(0, 0x4d, 0x5a)) return { what: "a Windows program", photo: false };
  if (is(0, 0x7f, 0x45, 0x4c, 0x46)) return { what: "a Linux program", photo: false };
  if (is(0, 0x25, 0x50, 0x44, 0x46)) return { what: "a PDF", photo: false };
  if (is(0, 0x50, 0x4b)) return { what: "a zip archive or an Office file", photo: false };
  if (is(0, 0x47, 0x49, 0x46)) return { what: "a GIF", photo: false };
  return { what: "something else", photo: false };
}

export const span = 30; // seconds a code lives
/** A six digit sign-in code, as an authenticator app makes it (RFC 6238). */
export async function codeAt(secret: Uint8Array<ArrayBuffer>, seconds: number) {
  const step = Math.floor(seconds / span), msg = new DataView(new ArrayBuffer(8));
  msg.setUint32(0, Math.floor(step / 2 ** 32)); msg.setUint32(4, step >>> 0);
  const key = await crypto.subtle.importKey("raw", secret, { name: "HMAC", hash: "SHA-1" }, false, ["sign"]);
  const mac = new DataView(await crypto.subtle.sign("HMAC", key, msg.buffer)), at = mac.getUint8(19) & 15;
  return String((mac.getUint32(at) & 0x7fffffff) % 1e6).padStart(6, "0");
}
