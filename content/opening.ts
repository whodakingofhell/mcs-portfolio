/** Visitors with a private link see the stars spell this first. Links come from Ches's own link maker; this public half of its key only checks them. */
export const greeting = {
  /** Stands on its own line above the company. */
  hello: "Hello,",
  key: { x: "VJatOHPlPwktKJJMrmtqm3S1-OcciPyHWGLqsJh1yLc", y: "7_sBQO_Aw_hsUYu2pryWwEhg4OMcva7UZ898KDEAkF8" },
} as const;

export type ShotContent = {
  id: string;
  /** Slug of the project it shows. Without one, `text` and `link` stand in. */
  project?: string;
  text?: string;
  link?: { href: string; label: string };
  title: string;
  note: string;
  clip: string;
  version: string;
  /** Frames also used as stills, before the clip loads and for reduced motion. */
  stills: readonly [string, string];
  /** Lights up word by word over the first half. */
  statement?: string;
  /** Height of the section in screens: more is slower. */
  screens: number;
  /** Takes over while the shot before is still pinned, so black meets black with no empty scroll between. */
  follows?: boolean;
  /** How the picture leaves: only its lights stay on, or it closes like the keyhole or like a dial. */
  leaves: "lights" | "keyhole" | "dial";
};

/** The last shot, before the contact section: back from the screen to the desk, then out of the window to the galaxy. */
export const closing: ShotContent = {
  id: "desk",
  leaves: "lights",
  title: "It all starts at one desk.",
  text: "The house, the shop, the clock and the planetarium are on it. There is room for your project.",
  note: "The desk is a 3D scene made for this site.",
  link: { href: "#contact", label: "Write to me" },
  clip: "/opening/desk",
  version: "v1",
  stills: ["0052", "0119"],
  screens: 3.6,
};
