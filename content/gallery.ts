/** Real screens for /design, grouped by project. Files live in public/design/ui/<name>.webp with a -sm version. */
export interface Screen {
  name: string;
  alt: string;
  width: number;
  height: number;
  /** A short muted recording instead of a still. */
  clip?: boolean;
}

export interface DesignGroup {
  title: string;
  line: string;
  href?: string;
  screens: Screen[];
}

export const designGroups: DesignGroup[] = [
  {
    title: "PlayVault",
    line: "My shop for pre-owned game discs. Dense information, one clear next step on every screen.",
    href: "/work/playvault-game-store",
    screens: [
      { name: "playvault-shop", alt: "The PlayVault game store shop page: a filter rail on the left and a grid of game cards with prices", width: 1920, height: 1200 },
      { name: "playvault-game", alt: "A PlayVault game page: a photo of the actual copy for sale, its price, an Add to cart button and a table of disc, region and box details", width: 1920, height: 1200 },
      { name: "playvault-filters", alt: "PlayVault on a phone with the filter sheet open: platform, genre and price chips above a Show 16 games button", width: 780, height: 1328 },
      { name: "playvault-logos", alt: "A row of PlayVault logo concepts built around a keyhole and a game case, in black, orange and ivory", width: 1920, height: 506 },
    ],
  },
  {
    title: "Philippine Skyland",
    line: "A property site you can look around in, from a phone.",
    href: "/work/skyland-real-estate",
    screens: [
      { name: "skyland-tour", alt: "A 360 degree render of a living room with a sofa, dining set and floor-to-ceiling windows onto a garden. Move across it to look around.", width: 3072, height: 938 },
      { name: "skyland-phone", alt: "The Skyland home page on a phone: Browse properties and Book an appraisal buttons above a small 3D house on a round lot that you can drag to turn", width: 780, height: 1688 },
    ],
  },
  {
    title: "BGround",
    line: "A background tool for product photos, redesigned around the one thing people came to do.",
    href: "/work/bground",
    screens: [
      { name: "bground-home", alt: "The BGround home page in its dark theme: the headline Clutter out. Studio shot in., a photo drop zone, and a ceramic cup on a 3D plinth", width: 1920, height: 1200 },
      { name: "bground-studio", alt: "The BGround creator studio in its dark theme: an empty canvas on the left and backdrop, shadow and export controls on the right", width: 1920, height: 1200 },
    ],
  },
  {
    title: "Kanto Lights",
    line: "A barrio street where every house is a game. The world is the menu.",
    href: "/lab/kanto-lights",
    screens: [
      { name: "kanto-street", alt: "Kanto Lights: a barrio street at dusk where each house is a game, with signboards for Sungka, Parolan, Tiangge and Tumbang Preso under string lights", width: 1920, height: 1080 },
      { name: "kanto-phone", alt: "Kanto Lights on a phone: one house fills the screen, with arrows to walk the street and a Play with friends button", width: 780, height: 1688 },
    ],
  },
  {
    title: "Sari-Sari Rush",
    line: "A corner-store game drawn pixel by pixel.",
    href: "/lab/sari-sari-rush",
    screens: [
      { name: "sari-gameplay", alt: "Sari-Sari Rush gameplay on a phone: customers line up at a pixel-art corner store and the player taps items to serve them before the jeepney leaves", width: 390, height: 692, clip: true },
      { name: "sari-hub-phone", alt: "The Sari-Sari Rush hub on a phone: the store sign, barrio clock, Open the store button and shift stats", width: 780, height: 1688 },
    ],
  },
  {
    title: "Shadeline",
    line: "A made-up air conditioning company, and the desk its team would use.",
    href: "/lab/shadeline",
    screens: [
      { name: "shadeline-quote", alt: "Shadeline Air Co. quote page: pick what your AC is doing from six symptom tiles, and a dark panel shows the likely cause and a sample price range", width: 1920, height: 1080 },
      { name: "shadeline-phone", alt: "Shadeline Air Co. home page on a phone with the headline It's 112 out, let's make it 76 in, and sticky Call now and Get a quote buttons", width: 780, height: 1688 },
      { name: "leaddesk-board", alt: "Shadeline Lead Desk: a board with Missed, Texted back, Talking and Booked columns while a missed call is being rescued by text", width: 1920, height: 1080 },
    ],
  },
];
