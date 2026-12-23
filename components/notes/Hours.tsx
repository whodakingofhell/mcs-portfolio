"use client";

import { useEffect, useState } from "react";

const places = [["UTC, as stored", "UTC"], ["Manila", "Asia/Manila"], ["London", "Europe/London"], ["New York", "America/New_York"]] as const;

const read = (tz: string, d: Date) => {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", second: "2-digit", weekday: "short", hourCycle: "h23" }).formatToParts(d).map((x) => [x.type, x.value]));
  return { day: p.weekday, time: `${p.hour}:${p.minute}:${p.second}`, at: (Number(p.hour) + Number(p.minute) / 60 + Number(p.second) / 3600) / 24 };
};

/** Four strips of day and night slide under one fixed line: the present moment. */
export function Hours() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="nf-hours">
      {places.map(([name, tz]) => {
        const t = now && read(tz, now);
        return (
          <div key={tz}>
            <p><span>{name}</span><span className="nf-time">{t ? `${t.day} ${t.time}` : "\u00a0"}</span></p>
            {/* the strip is three days wide, so it never runs out on either side */}
            <div className="nf-strip"><i style={{ transform: `translateX(${-((1 + (t?.at ?? 0.5)) / 3) * 100}%)` }}>{Array.from({ length: 12 }, (_, i) => <b key={i}>{String((i % 4) * 6).padStart(2, "0")}</b>)}</i></div>
          </div>
        );
      })}
    </div>
  );
}
