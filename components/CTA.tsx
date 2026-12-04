import Icon from "./Icon";

export default function CTA() {
  return (
    <section className="bg-paper py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="relative overflow-hidden rounded-[2rem] bg-ink-900 px-6 py-16 text-center text-white sm:px-16 sm:py-24">
          <div className="grid-overlay absolute inset-0 [--grid-color:rgb(255_255_255/0.07)]" />
          <div className="pointer-events-none absolute -top-24 left-1/4 h-72 w-72 rounded-full bg-accent/35 blur-3xl" />
          <div className="pointer-events-none absolute -right-16 -bottom-24 h-72 w-72 rounded-full bg-orange-600/30 blur-3xl" />

          <div className="relative">
            <h2 className="mx-auto max-w-3xl font-display text-4xl font-bold tracking-tight sm:text-6xl">Your voice is the new keyboard.</h2>
            <p className="mx-auto mt-5 max-w-xl text-lg leading-relaxed text-white/60">Stop typing reminders to yourself. Say them once and let Jarvis keep track.</p>
            <div className="mt-10 flex flex-wrap justify-center gap-3">
              <a href="#demo" className="inline-flex items-center gap-2 rounded-full bg-white px-7 py-4 font-semibold text-ink-900 transition hover:-translate-y-0.5">
                <Icon name="mic" /> Speak your first TODO
              </a>
              <a href="#features" className="inline-flex items-center gap-2 rounded-full bg-linear-to-r from-accent-from to-accent-to px-7 py-4 font-semibold text-white transition hover:-translate-y-0.5">
                Explore features <Icon name="arrow" className="h-4 w-4" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
