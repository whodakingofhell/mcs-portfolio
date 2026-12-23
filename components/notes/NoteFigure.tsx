import { Hours } from "./Hours";
import "./figures.css";

/** One line for each of the 601 runs in the note. The lit ones are the 7.8% that finished. */
const runs = 601, finished = Math.round(runs * 0.078), cols = 101, rows = Math.ceil(runs / cols);
const lit = new Set<number>();
for (let i = 0, n = 17; lit.size < finished; i++) { n = (n * 73 + 41) % 604; if (n < runs) lit.add(n); }
const tick = (i: number) => `M${(i % cols) * 10 + 5} ${Math.floor(i / cols) * 34 + 3}v24`;
const all = Array.from({ length: runs }, (_, i) => i);

function Runs() {
  return (
    <svg className="nf-runs" viewBox={`0 0 ${cols * 10} ${rows * 34}`} aria-hidden="true">
      <linearGradient id="nf-scan"><stop stopColor="#cfe0ff" stopOpacity="0" /><stop offset="0.85" stopColor="#cfe0ff" stopOpacity="0.3" /><stop offset="1" stopColor="#cfe0ff" stopOpacity="0" /></linearGradient>
      <path className="dim" d={all.filter((i) => !lit.has(i)).map(tick).join("")} />
      {/* four groups, so they breathe out of step */}
      {[0, 1, 2, 3].map((g) => <path key={g} className="lit" style={{ "--g": g } as React.CSSProperties} d={[...lit].filter((_, k) => k % 4 === g).map(tick).join("")} />)}
      <rect className="scan" width="150" fill="url(#nf-scan)" height={rows * 34} />
    </svg>
  );
}

/** Two orders leave a phone. Only one of them is ever heard. */
function Alert() {
  const lane = (name: string, stops: string[], ok: boolean) => (
    <div className={`nf-lane${ok ? " ok" : ""}`}>
      <p>{name}</p>
      <ol>{stops.map((s) => <li key={s}><span>{s}</span></li>)}</ol>
    </div>
  );
  return <div className="nf-alert">{lane("Before", ["Buyer's phone", "Browser storage", "Nothing"], false)}{lane("After", ["Buyer's phone", "Server", "Discord"], true)}</div>;
}

const figures: Record<string, { art: React.ReactNode; note: string }> = {
  "most-agent-runs-failed": { art: <Runs />, note: "Each line is one of the 601 runs. The lit 7.8% finished. They are in no particular order." },
  "order-alert-only-on-my-laptop": { art: <Alert />, note: "The same order, before and after the alert moved to the server." },
  "store-time-in-utc": { art: <Hours />, note: "Right now, in four places. The line is one moment, and only the names for it differ." },
};

/** The idea of a note as a picture that moves. In the list it is only decoration, so it has no caption there. */
export function NoteFigure({ slug, bare = false }: { slug: string; bare?: boolean }) {
  const f = figures[slug];
  if (!f) return null;
  return bare ? <div className="nf" aria-hidden="true">{f.art}</div> : <figure className="nf">{f.art}<figcaption>{f.note}</figcaption></figure>;
}
