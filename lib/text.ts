/** Cuts text at a word boundary so it fits a meta description (about 155 to 160 characters). */
export function clip(text: string, max = 158): string {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, t.lastIndexOf(" ", max - 1));
  return `${cut.replace(/[,;:.]$/, "")}…`;
}
