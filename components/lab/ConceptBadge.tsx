/** Every concept carries this label wherever it appears, so a made-up brand is never mistaken for client work. */
export function ConceptBadge() {
  return (
    <span className="inline-flex w-fit items-center rounded-sm border border-accent px-2 py-0.5 font-mono text-xs text-accent">
      Concept project, not a client
    </span>
  );
}
