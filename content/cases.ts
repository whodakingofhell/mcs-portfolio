/** Pictures for the project pages: what each page opens on, and the real screens under it. Words come from content/orrery.ts and content/projects.ts. */

/** Projects with a rendered film: how far scrolling rewinds it, in seconds from its start. The names of the clips are in content/orrery.ts. */
export const rewindTo: Record<string, number> = {
  "paios-agent-ops": 0.75, // back out through the brass door
  "playvault-game-store": 0.7, // out of the shop, to its keyhole
  "skyland-real-estate": 1.2, // away from the house, to the islands
  "ai-appointment-assistant": 2.7, // the clock comes apart
};

/** Projects that show real screens. The others show their own numbers. */
export const screensOf: Record<string, string[]> = {
  "playvault-game-store": ["playvault-shop", "playvault-filters"],
  "skyland-real-estate": ["skyland-tour", "skyland-phone"],
  bground: ["bground-home", "bground-studio"],
  "ui-ux-brand-graphics": ["shadeline-quote", "kanto-phone"],
};
