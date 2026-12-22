/** Words and settings for the opening shot. Change these to restyle it; nothing here is code. */
export const opening = {
  headline: "I automate the work you repeat.",
  role: "AI automation and full-stack developer, based in the Philippines.",
  statement:
    "Support taught me where the hours go: the same reply typed again and again, the booking nobody saw. I build that work away.",
} as const;

export const scene = {
  /** Where the camera comes down: Manila. */
  land: { lat: 14.6, lon: 121 },
  /** Packed map. R: surface, G: clouds, B: city lights. */
  earth: { large: "/opening/earth-4k-v1.webp", small: "/opening/earth-2k-v1.webp" },
  dust: { large: 90000, small: 42000 },
  lines: { large: 7000, small: 3200 },
  /** How far Earth turns while it comes into view. */
  spinDegrees: 75,
} as const;
