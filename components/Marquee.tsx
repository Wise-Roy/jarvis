const TAGS = [
  "Deepgram speech-to-text",
  "Installable PWA",
  "Offline-first",
  "AI transcript cleanup",
  "Natural TTS",
  "Voice commands",
  "Edit by typing or speaking",
  "Cross-device sync",
];

export default function Marquee() {
  return (
    <section className="relative overflow-hidden border-y border-ink-900/5 bg-paper-warm py-6" aria-label="Highlights">
      <div className="marquee gap-10 pr-10">
        {[...TAGS, ...TAGS].map((tag, i) => (
          <span key={i} aria-hidden={i >= TAGS.length} className="flex shrink-0 items-center gap-3 text-lg font-medium whitespace-nowrap text-ink-900/70">
            <span className="h-2 w-2 rounded-full bg-accent" />
            {tag}
          </span>
        ))}
      </div>
      <div className="pointer-events-none absolute inset-y-0 left-0 w-24 bg-linear-to-r from-paper-warm to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-24 bg-linear-to-l from-paper-warm to-transparent" />
    </section>
  );
}
