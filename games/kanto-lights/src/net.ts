// Online rooms over Supabase Realtime (free plan): broadcast for moves, presence for who is in the room.
// No accounts and no database. A room is just a 4-letter code that two phones share.
import { RealtimeClient, type RealtimeChannel } from "@supabase/realtime-js";

const URL = "https://kwlkbxznyecufazlfydw.supabase.co/realtime/v1";
// Publishable (public) key. Safe in the browser: it can only join realtime channels, there are no tables.
const KEY = "sb_publishable_12eAT13qvaECehNEiDLU_A_Cmyyb_LQ";

const LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ"; // no I, L, O: easy to read out loud

export type Msg =
  | { t: "hello"; name: string }
  | { t: "start"; game: "sungka" | "parol"; host: string; guest: string; level?: number; hostFirst: boolean }
  | { t: "move"; n: number; pit: number }
  | { t: "pmove"; n: number; m: string }
  | { t: "again" }
  | { t: "full"; to: string }
  | { t: "bye" }
  // Game Night (host is the only source of truth)
  | { t: "gn"; s: unknown }
  | { t: "gn-hi"; name: string }
  | { t: "gn-answer"; q: number; c: number }
  | { t: "gn-solved"; r: number; lv: number; stars: number }
  | { t: "gn-kick"; to: string };

export interface Peer { id: string; name: string; at: number }

export interface Room {
  code: string;
  me: string;
  isHost: boolean;
  peers: () => Peer[];
  send: (m: Msg) => void;
  leave: () => void;
}

let client: RealtimeClient | null = null;

export function newCode() {
  const a = new Uint32Array(4);
  crypto.getRandomValues(a);
  return Array.from(a, (n) => LETTERS[n % LETTERS.length]).join("");
}

export function validCode(c: string) {
  return new RegExp(`^[${LETTERS}]{4}$`).test(c);
}

// Game Night codes are 5 letters so one join box can tell a night from a 1-on-1 room.
export function newNightCode() {
  const a = new Uint32Array(5);
  crypto.getRandomValues(a);
  return Array.from(a, (n) => LETTERS[n % LETTERS.length]).join("");
}
export function validNightCode(c: string) {
  return new RegExp(`^[${LETTERS}]{5}$`).test(c);
}

export function myId() {
  let id = sessionStorage.getItem("kanto.id");
  if (!id) {
    const a = new Uint8Array(8);
    crypto.getRandomValues(a);
    id = Array.from(a, (n) => n.toString(16).padStart(2, "0")).join("");
    sessionStorage.setItem("kanto.id", id);
  }
  return id;
}

export function join(
  code: string,
  name: string,
  isHost: boolean,
  on: { msg: (m: Msg, from: string) => void; peers: (p: Peer[]) => void; status: (s: "connecting" | "live" | "error") => void },
  prefix = "kanto-",
): Room {
  if (!client) client = new RealtimeClient(URL, { params: { apikey: KEY } });
  const me = myId();
  const ch: RealtimeChannel = client.channel(prefix + code, {
    config: { broadcast: { self: false, ack: false }, presence: { key: me } },
  });
  let list: Peer[] = [];
  const enteredAt = Date.now();

  ch.on("broadcast", { event: "m" }, ({ payload }) => {
    const p = payload as { from?: unknown; m?: unknown };
    if (typeof p?.from !== "string" || !p.m || typeof p.m !== "object") return;
    on.msg(p.m as Msg, p.from);
  });
  ch.on("presence", { event: "sync" }, () => {
    const st = ch.presenceState() as Record<string, { name?: unknown; at?: unknown }[]>;
    list = Object.entries(st)
      .map(([id, metas]) => ({ id, name: String(metas[0]?.name ?? "Guest").slice(0, 14), at: Number(metas[0]?.at) || 0 }))
      .sort((a, b) => a.at - b.at);
    on.peers(list);
  });
  on.status("connecting");
  ch.subscribe(async (status) => {
    if (status === "SUBSCRIBED") {
      await ch.track({ name, at: isHost ? 0 : enteredAt });
      on.status("live");
    } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
      on.status("error");
    }
  });

  return {
    code,
    me,
    isHost,
    peers: () => list,
    send: (m: Msg) => { ch.send({ type: "broadcast", event: "m", payload: { from: me, m } }); },
    leave: () => {
      ch.send({ type: "broadcast", event: "m", payload: { from: me, m: { t: "bye" } } });
      ch.untrack();
      client?.removeChannel(ch);
    },
  };
}
