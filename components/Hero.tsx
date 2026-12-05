import Robot from "./Robot";
import Icon from "./Icon";

const TRUST = ["No sign-up", "Works offline", "iPhone & Android"];

export default function Hero() {
  return (
    <section id="top" className="relative overflow-hidden pt-32 pb-20 lg:pt-40 lg:pb-28">
      <div className="aurora">
        <span className="-top-40 -left-32 h-[36rem] w-[36rem] bg-orange-200" />
        <span className="top-20 -right-32 h-[28rem] w-[28rem] bg-orange-300/60 [animation-delay:-6s]" />
        <span className="-bottom-40 left-1/3 h-[24rem] w-[24rem] bg-orange-100 [animation-delay:-12s]" />
      </div>
      <div className="grid-overlay absolute inset-0" />

      <div className="relative mx-auto grid max-w-7xl items-center gap-16 px-4 sm:px-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <span className="glass inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-medium">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-75" />
              <span className="relative h-2 w-2 rounded-full bg-accent" />
            </span>
            Voice-first PWA · Powered by Deepgram AI
          </span>

          <h1 className="mt-6 font-display text-5xl font-bold leading-[1.02] tracking-tight sm:text-6xl lg:text-7xl">
            Speak it.
            <br />
            <span className="gradient-text">Jarvis writes it.</span>
          </h1>

          <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-900/60">
            Talk through your day. Jarvis turns rambling voice notes into clean, prioritized TODOs, lets you fix anything it got wrong, and reads your list back when your hands are busy.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#demo" className="inline-flex items-center gap-2 rounded-full bg-ink-900 px-6 py-3.5 font-semibold text-white transition hover:-translate-y-0.5 hover:shadow-xl">
              <Icon name="mic" /> Try the voice demo
            </a>
            <a href="#how" className="inline-flex items-center gap-2 rounded-full bg-linear-to-r from-accent-from to-accent-to px-6 py-3.5 font-semibold text-white shadow-lg shadow-orange-300/50 transition hover:-translate-y-0.5">
              See how it works <Icon name="arrow" className="h-4 w-4" />
            </a>
          </div>

          <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium text-ink-900/70">
            {TRUST.map((t) => (
              <li key={t} className="flex items-center gap-1.5">
                <Icon name="check" className="h-4 w-4 text-accent" /> {t}
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-5">
          <div className="relative mx-auto aspect-square w-full max-w-md">
            <div className="absolute inset-0 animate-spin-slow rounded-full border border-dashed border-ink-900/15">
              <span className="absolute -top-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full bg-accent" />
              <span className="absolute -bottom-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full bg-ink-900" />
            </div>
            <div className="absolute inset-10 animate-spin-reverse rounded-full border border-orange-300/70">
              <span className="absolute top-1/2 -left-1.5 h-3 w-3 -translate-y-1/2 rounded-full bg-ink-900" />
              <span className="absolute top-1/2 -right-1.5 h-3 w-3 -translate-y-1/2 rounded-full bg-accent" />
            </div>
            <div className="glass absolute inset-20 grid place-items-center rounded-full shadow-2xl shadow-orange-200/60">
              <Robot className="w-3/5 animate-float-slow" />
            </div>

            <div className="glass absolute top-6 -left-2 max-w-[13rem] animate-float-slow rounded-2xl px-4 py-2.5 text-sm font-medium sm:-left-8">
              &ldquo;Remind me to ship the API at 5&rdquo;
            </div>
            <div className="glass absolute right-0 bottom-16 flex animate-float-slow items-center gap-1.5 rounded-2xl px-4 py-2.5 text-sm font-semibold [animation-delay:-3s] sm:-right-6">
              <Icon name="check" className="h-4 w-4 text-accent" /> TODO added
            </div>
            <div className="glass absolute bottom-2 left-6 flex animate-float-slow items-center gap-1.5 rounded-2xl px-4 py-2.5 text-sm font-medium [animation-delay:-5s]">
              <Icon name="sparkles" className="h-4 w-4 text-accent" /> <span className="shimmer-text">AI editing…</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
