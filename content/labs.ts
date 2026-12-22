/**
 * Write-ups for the Lab pieces. The page and its Markdown twin are both made from this file.
 * Text may hold [links](/path).
 */
export type LabBlock =
  | { heading: string; paras: string[] }
  | { heading: string; list: string[] }
  | { heading: string; items: readonly (readonly [string, string])[] }
  | { heading: string; paras: string[]; swatches: { name: string; hex: string; note: string }[] }
  | { heading: string; paras: string[]; images: LabImage[] };

export interface LabImage { src: string; alt: string; width: number; height: number; caption?: string }

export interface LabPage {
  slug: string;
  metaTitle: string;
  description: string;
  /** Text on the main button. */
  open: string;
  hero?: LabImage;
  blocks: LabBlock[];
}

export const labs: LabPage[] = [
  {
    slug: "shadeline",
    metaTitle: "Shadeline Air Co. (concept)",
    description: "Concept project: an HVAC lead site designed in Figma and built in Next.js, with a symptom check, sample price ranges and a live CSS 3D rooftop.",
    open: "Open the live demo",
    hero: { src: "/lab/shadeline/desktop-home.webp", alt: "Shadeline home page: headline 'It's 112° out. Let's make it 76° in.', a rooftop scene with an AC unit, and a thermostat card.", width: 2880, height: 1800, caption: "The live demo at desktop width. The rooftop is CSS 3D, not a video." },
    blocks: [
      { heading: "The brief I set", paras: [
        "Someone in Phoenix opens an AC company's site because their house is getting hot. They want to know three things: what's wrong, roughly what it costs, and when someone can come. Most trades sites ask for their details before answering any of that.",
        "Shadeline answers first. The goal of every screen is a booked arrival window, reached without a phone call if the visitor prefers.",
      ] },
      { heading: "Design decisions", items: [
        ["Answer before asking", "The first thing to tap is a symptom, not a contact form. The visitor gets a likely cause and a thing to check before anyone asks for their number."],
        ["Show a price range up front", "Each answer shows a typical range, clearly marked as sample data. A range sets expectations without promising a price nobody has quoted yet."],
        ["One color means heat", "Sun coral is reserved for the outside temperature, urgency and the phone number. Everything else that's clickable is shade teal, so the eye always finds the call button."],
        ["Windows, not callbacks", "The quote form ends with real arrival windows instead of \"we'll call you\". Full and past windows are shown as closed, the way a dispatcher's board would."],
        ["Thumbs first", "On phones a dock with Call and Get a quote stays at the bottom of the screen. Every target is at least 44px tall."],
      ] },
      { heading: "A palette of its own", paras: ["The colors were generated as OKLCH ramps (sun-bleached adobe neutrals, a deep shade teal and a sun coral), then every text pairing was measured against WCAG AA before any screen was drawn."], swatches: [
        { name: "Adobe 50", hex: "#fcf6ef", note: "Background" },
        { name: "Adobe 950", hex: "#1d1914", note: "Text, 16.3:1 on background" },
        { name: "Shade teal 800", hex: "#254a50", note: "Every action. White on it: 9.7:1" },
        { name: "Night 950", hex: "#101c1d", note: "Answer and summary cards" },
        { name: "Sun coral 500", hex: "#e65b2d", note: "Heat, urgency and the phone only" },
      ] },
      { heading: "In Figma", paras: ["Colors live in a variables collection, and every screen is built from components: Button (primary, secondary, call), Symptom tile (default, selected, with a swappable icon), Service card and Field. The same names carry over into the code."], images: [
        { src: "/lab/shadeline/figma-quote.webp", alt: "Figma frame of the quote page: a three-step progress bar, address fields and a dark summary card.", width: 1440, height: 791 },
        { src: "/lab/shadeline/figma-phone.webp", alt: "Figma frame of the phone home page with a sticky Call now and Get a quote bar.", width: 390, height: 844 },
      ] },
      { heading: "The live rooftop", paras: [
        "Drag the indoor temperature and the whole scene answers: the fan speeds up, cold air rises faster, the shade line stretches across the roof and the heat rings fade. It's a few kilobytes of CSS 3D and one animation loop, not a video.",
        "Only transform and opacity animate, springs step at a fixed 1/120 s so they feel the same at 60 or 144 Hz, the loop pauses when the scene is off screen, and visitors who prefer reduced motion get a still frame.",
      ] },
      { heading: "What I'd measure with a real client", paras: [
        "There are no results here, because a concept has no real visitors. With a real company I'd track how many visitors use the symptom check, where people leave the three-step form, calls from the phone dock, and which symptoms come up most each month.",
        "Quotes booked in the demo are saved in your own browser only, and the [Lead Desk](/lab/missed-lead-desk) picks them up and shows them on its board.",
      ] },
    ],
  },
  {
    slug: "missed-lead-desk",
    metaTitle: "Shadeline Lead Desk (concept)",
    description: "Concept project: a missed-call text-back automation and the dashboard that shows it working, built for the fictional Shadeline Air Co.",
    open: "Open the live board",
    blocks: [
      { heading: "The brief I set", paras: [
        "A small trades business misses calls all day: the owner is on a roof, the office is on another line. A caller who hears voicemail often just calls the next company on the list.",
        "The automation answers every missed call with a text inside a minute, logs it and tells the team. The dashboard exists so the owner can trust it is working, and it's the same board where website quotes from [Shadeline](/lab/shadeline) show up.",
      ] },
      { heading: "Design decisions", items: [
        ["Show the rescue, not a chart", "A dashboard of numbers doesn't prove an automation works. \"Ring the line\" plays a full missed call in about 12 seconds: the card moves across the board, the text appears in the thread and each step of the flow lights up as it runs."],
        ["One number up top", "The highlighted stat is \"texted back within a minute\". It's the promise the automation makes, so it's the first thing the owner sees."],
        ["A person's name on every text", "The reply is signed by a real first name and asks one plain question. It's written to sound like the office, not like a bot."],
        ["Wait before texting", "The flow waits 20 seconds so a person in the office can call back first. If someone does, the text never goes out."],
        ["Hand off to a human fast", "As soon as the customer replies, the team chat gets a ping. The automation starts the conversation and a person finishes it."],
      ] },
      { heading: "A palette of its own", paras: ["Generated as OKLCH ramps: ledger paper and graphite for the desk, a deep answer green for everything you can press, and a missed red kept for one job only. Every text pairing was measured against WCAG AA first."], swatches: [
        { name: "Ledger 50", hex: "#f8f7f1", note: "Background" },
        { name: "Graphite 950", hex: "#1b1915", note: "Text, 16.4:1 on background" },
        { name: "Answer green 800", hex: "#294d37", note: "Every action. White on it: 9.5:1" },
        { name: "Answer green 100", hex: "#e4f2ea", note: "The one number that matters" },
        { name: "Missed red 500", hex: "#ed4f44", note: "Only for calls nobody answered" },
      ] },
      { heading: "On a phone", paras: [
        "Owners check this from a truck, so the board stacks by stage on a phone, and tapping a lead scrolls straight to its texts.",
        "Status changes are announced to screen readers through a polite live region, and everything works with a keyboard.",
      ], images: [{ src: "/lab/missed-lead-desk/phone.webp", alt: "The Lead Desk on a phone: stats in two columns, then the board stacked by stage.", width: 1170, height: 2532 }] },
      { heading: "What I'd measure with a real client", paras: [
        "There are no results here, because a concept has no real callers. With a real business I'd track missed calls per week, how many get a text inside a minute, how many reply, and how many of those turn into a booked visit.",
        "In this demo nothing is sent and nothing leaves your browser.",
      ] },
    ],
  },
  {
    slug: "sari-sari-rush",
    metaTitle: "Sari-Sari Rush (concept game)",
    description: "Concept project: a pixel-art corner-store game with three modes, earned perks, utang choices and restocking, built as an HTML5 playable ad inside a hub that works offline.",
    open: "Play it now",
    blocks: [
      { heading: "What you're watching", list: [
        "A perk picked before the shift, here Si Kuya, who refills empty shelves.",
        "Orders for one or two items, with a check mark as each one is handed over.",
        "A shelf that runs out (\"Ubos!\") and fills back up.",
        "Pandesal and kape arriving partway through the shift.",
        "A customer asking for utang, and the choice to lend.",
        "The fiesta bonus, nightfall and the printed receipt at the end.",
      ] },
      { heading: "The brief I set", paras: [
        "Build a playable ad, the small interactive games that run inside mobile ads, from scratch: something a studio could drop into an ad network as is. It had to load fast, teach itself in one second and end on a clear call to action.",
        "Then wrap it in a hub so it also stands alone as a game you can come back to: modes, a record of your shifts and an install button, all without an account.",
      ] },
      { heading: "Design decisions", items: [
        ["One verb first, choices later", "The first customer teaches the game: tap what they want. Everything else arrives while you play. Pandesal and kape are delivered mid-shift, shelves empty and need a refill tap, and later customers order two things at once."],
        ["Customers who talk back", "People say \"Pabili po!\" when they arrive and get impatient when you are slow. Some ask for utang, and you decide: lend it, and most pay you back later with a little extra, or point at the \"Bawal ang utang\" sign. The receipt shows who still owes you."],
        ["Perks you earn, never buy", "Before each shift you pick one perk: a fan that keeps customers patient, a radio that brings more suki, a bigger shelf, a helper who refills, or a charm that forgives one wrong tap. They unlock with lifetime tips and are never sold."],
        ["Three ways to play", "Shift is the 30-second classic. Daily Route gives everyone the same customers each day, with no perks, and only your first try counts. Fiesta Weekend runs 45 seconds with double tips and a busier crowd."],
        ["A real place, not a cartoon", "Pixel people at real proportions, string lights, sachets on a wire, a passing jeepney and a hand-lettered \"Bawal ang utang\" sign. The sky moves from dusk to night as the shift runs, and the soundtrack is made live in the browser."],
        ["Small enough for an ad network", "The whole game is one HTML file of about 70 KB with its pixel font inlined, far under the size limits ad networks set for playables."],
      ] },
      { heading: "The hub, in Figma and in code", paras: ["The hub was designed in Figma first, as editable frames built from components: a rail tab set, stat cards and icons. The coded version keeps your shifts in this browser only, works offline once loaded and can be installed to a phone's home screen."], images: [
        { src: "/lab/sari-sari-rush/figma-hub-home.webp", alt: "Figma frame of the hub home: a side rail, the headline 'Tonight's shift is waiting.', a glowing orb timer and four stat cards.", width: 1440, height: 900 },
        { src: "/lab/sari-sari-rush/hub-home.webp", alt: "The coded hub home in the browser, matching the Figma frame, with tips per shift shown as a bar chart.", width: 1440, height: 900 },
      ] },
      { heading: "What I'd measure with a real studio", paras: [
        "There are no results here, because nobody has run it as an ad yet. In a real campaign I'd track how many people start a shift, how many finish it, taps on the end card's call to action, and load time on slow phones.",
        "Numbers you see in the hub come from your own play on this device. Nothing is sent anywhere.",
      ] },
    ],
  },
  {
    slug: "kanto-lights",
    metaTitle: "Kanto Lights (concept game)",
    description: "Concept project: a cozy pixel-art street of Filipino mini-games. Sungka with two bots, a lantern-making puzzle, online rooms with no accounts, and a shop that sells looks only.",
    open: "Walk the street",
    hero: { src: "/lab/kanto-lights/street.webp", alt: "Pixel-art barrio street at night: a nipa house with a Sungka sign, a lantern workshop with four glowing star lanterns, a striped tiangge stall and a dark lot marked Opens soon, under string lights.", width: 2880, height: 1800, caption: "The home screen at 8:56 PM, game time. Drawn at low resolution and scaled up pixel for pixel." },
    blocks: [
      { heading: "The brief I set", paras: [
        "Make a gentle mini-game collection you can play alone, on one phone with someone next to you, or online with a friend far away. The games come from Filipino childhood: Sungka, Christmas lanterns, and later Tumbang Preso and a jeepney route puzzle.",
        "Design it like a studio would: the world is the interface, the bots feel like people, and the shop never sells an advantage.",
      ] },
      { heading: "Design decisions", items: [
        ["The street is the menu", "There's no dashboard on top of the game. You walk a barrio street, and each house is a game: Lola's porch for Sungka, the lantern workshop, the tiangge for cosmetics. Two lots are still dark and open in later updates."],
        ["Its own clock", "A clock on the street runs one game minute per real second, from Friday at 5:30 PM into the night. The sky, the string lights and the crickets follow it. It doesn't try to match your real time zone."],
        ["Bots with personalities", "Lola looks one move ahead and is sometimes generous. Tito Ben searches several moves deep with minimax and alpha-beta pruning, and still answers in about a tenth of a second."],
        ["A puzzle that is always solvable", "Every lantern is built by scrambling a finished design with legal moves, then a breadth-first search finds the shortest fix. That number is the target you see, so three stars always means you matched the best answer."],
        ["Friends without accounts", "A room is a 4-letter code over Supabase Realtime on the free plan. Moves are checked on both phones before they're applied, so the two boards can't drift apart."],
        ["Game Night for a whole group", "One laptop or TV hosts with a 5-letter code and up to 30 phones join in 2 to 4 teams for Barrio Trivia and a lantern race. Team scores are averages, so a bigger team doesn't win by size. Only first names are used, the host can remove anyone, and nothing is kept after the night."],
        ["A fair shop", "Coins come only from finishing games, prices are printed on every item, and nothing changes the odds of winning. No real money, no loot boxes, no energy timers, no ads."],
      ] },
      { heading: "The two open houses", paras: [], images: [
        { src: "/lab/kanto-lights/sungka.webp", alt: "Sungka board on a phone, turned upright: two columns of seven houses with shell counts and a store at each end. The status line reads Lola is thinking.", width: 780, height: 1328, caption: "Sungka against Lola, phone layout." },
        { src: "/lab/kanto-lights/parol.webp", alt: "Lantern puzzle on a phone: a large red and gold star lantern with numbered points, a small order card to match, and Flip and Spin buttons.", width: 780, height: 1328, caption: "Lantern 1 at the Parolan, one move in." },
      ] },
      { heading: "What I'd measure next", paras: ["There are no player numbers yet. The first test is simple: how many rooms get a second player, how many games get finished, and whether a group that tries Game Night asks for another one. Coins, lanterns and settings stay in your own browser. Online rooms pass moves between two phones and store nothing."] },
    ],
  },
];

export const getLab = (slug: string) => labs.find((l) => l.slug === slug);
