// Barrio Trivia. Plain facts about the Philippines, its food and its Christmas.
// a = index of the right answer. Every item was checked against a common reference before it went in.
export interface Q { q: string; o: [string, string, string, string]; a: number }

export const QUESTIONS: Q[] = [
  { q: "Rizal Day falls on which date?", o: ["June 12", "December 30", "August 21", "November 30"], a: 1 },
  { q: "Simbang Gabi is a run of how many dawn masses before Christmas?", o: ["7", "9", "12", "3"], a: 1 },
  { q: "Which province holds the Giant Lantern Festival?", o: ["Cebu", "Iloilo", "Pampanga", "Laguna"], a: 2 },
  { q: "Puto bumbong gets its purple color from what?", o: ["Ube jam", "Purple sticky rice", "Food dye only", "Purple corn"], a: 1 },
  { q: "Bibingka is traditionally baked in a clay pot lined with what?", o: ["Banana leaves", "Coconut husk", "Paper", "Pandan leaves"], a: 0 },
  { q: "What is the capital of the Philippines?", o: ["Quezon City", "Cebu City", "Davao City", "Manila"], a: 3 },
  { q: "Which is the largest island in the Philippines?", o: ["Mindanao", "Luzon", "Samar", "Palawan"], a: 1 },
  { q: "The Chocolate Hills are in which province?", o: ["Bohol", "Bukidnon", "Batanes", "Benguet"], a: 0 },
  { q: "Mayon Volcano is in which province?", o: ["Sorsogon", "Camarines Sur", "Albay", "Batangas"], a: 2 },
  { q: "Taal Volcano is in which province?", o: ["Cavite", "Batangas", "Quezon", "Laguna"], a: 1 },
  { q: "Noche Buena is the family meal eaten when?", o: ["New Year's Day", "Christmas Eve night", "All Saints' Day", "Three Kings' Day"], a: 1 },
  { q: "The first jeepneys were rebuilt from vehicles left over from which war?", o: ["World War I", "World War II", "Korean War", "Vietnam War"], a: 1 },
  { q: "What is the currency of the Philippines?", o: ["Peso", "Rupiah", "Baht", "Ringgit"], a: 0 },
  { q: "Halo-halo literally means what?", o: ["Cold-cold", "Mix-mix", "Sweet-sweet", "Ice-ice"], a: 1 },
  { q: "Sinigang usually gets its sour taste from which fruit?", o: ["Mango", "Lemon", "Tamarind", "Pineapple"], a: 2 },
  { q: "Classic adobo is simmered mainly in what?", o: ["Coconut milk", "Vinegar and soy sauce", "Tomato sauce", "Fish sauce and lime"], a: 1 },
  { q: "The Banaue Rice Terraces are in which province?", o: ["Ifugao", "Abra", "Kalinga", "Apayao"], a: 0 },
  { q: "Boracay is part of which province?", o: ["Antique", "Capiz", "Aklan", "Romblon"], a: 2 },
  { q: "Philippine Independence Day is on which date?", o: ["July 4", "June 12", "December 25", "August 30"], a: 1 },
  { q: "The Puerto Princesa Underground River is on which island?", o: ["Mindoro", "Palawan", "Panay", "Negros"], a: 1 },
  { q: "A traditional parol is shaped like what?", o: ["A star", "A bell", "A tree", "A moon"], a: 0 },
  { q: "Which fruit is Davao best known for?", o: ["Durian", "Lanzones", "Rambutan", "Santol"], a: 0 },
  { q: "The tinikling dance is done between what?", o: ["Two ropes", "Two bamboo poles", "Two benches", "Two lines of chairs"], a: 1 },
  { q: "Mount Apo, the country's highest peak, is on which island?", o: ["Luzon", "Samar", "Mindanao", "Mindoro"], a: 2 },
];

export function pickQuestions(n: number, seed: number): number[] {
  const idx = QUESTIONS.map((_, i) => i);
  let s = seed >>> 0;
  const r = () => ((s = (Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9) >>> 0) / 4294967296);
  for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
  return idx.slice(0, n);
}
