import Robot from "./Robot";
import Icon from "./Icon";

const POINTS = [
  ["Offline-first", "Loads instantly and works on a plane, in a tunnel, anywhere."],
  ["Home-screen install", "One tap to add. Opens full-screen like a native app."],
  ["Local storage", "Your tasks stay on your device. No account required."],
  ["No app store", "No downloads, no reviews, no waiting for updates."],
];

const MOCK_TODOS = [
  { text: "Ship the API", tag: "high", style: "bg-ink-900 text-white" },
  { text: "Call mom", tag: "low", style: "bg-orange-100 text-orange-700" },
  { text: "Book dentist", tag: "med", style: "bg-paper-warm text-ink-900 ring-1 ring-ink-900/10" },
  { text: "Buy oat milk", tag: "med", style: "bg-paper-warm text-ink-900 ring-1 ring-ink-900/10" },
];

export default function PWASection() {
  return (
    <section id="pwa" className="relative overflow-hidden bg-ink-900 py-24 text-white sm:py-32">
      <div className="pointer-events-none absolute -top-32 -left-32 h-96 w-96 rounded-full bg-accent/30 blur-3xl" />
      <div className="pointer-events-none absolute -right-20 bottom-0 h-80 w-80 rounded-full bg-orange-600/25 blur-3xl" />

      <div className="relative mx-auto grid max-w-7xl items-center gap-16 px-4 sm:px-6 lg:grid-cols-2">
        <div>
          <p className="text-sm font-semibold tracking-widest text-accent uppercase">Progressive Web App</p>
          <h2 className="mt-3 font-display text-4xl font-bold tracking-tight sm:text-5xl">A real app. Lives on your home screen.</h2>
          <p className="mt-4 max-w-lg text-lg leading-relaxed text-white/60">Install Jarvis straight from your browser on any phone, tablet or laptop.</p>

          <ul className="mt-10 grid gap-6 sm:grid-cols-2">
            {POINTS.map(([title, body]) => (
              <li key={title} className="flex gap-3">
                <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-accent text-white">
                  <Icon name="check" className="h-3.5 w-3.5" />
                </span>
                <div>
                  <h3 className="font-bold">{title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-white/60">{body}</p>
                </div>
              </li>
            ))}
          </ul>

          <div className="mt-10 flex flex-wrap gap-3">
            <a href="#demo" className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3.5 font-semibold text-ink-900 transition hover:-translate-y-0.5">
              Open the demo <Icon name="arrow" className="h-4 w-4" />
            </a>
            <a href="/app" className="inline-flex items-center gap-2 rounded-full px-6 py-3.5 font-semibold text-white ring-1 ring-white/25 transition hover:bg-white/10">
              <Icon name="download" className="h-4 w-4 text-accent" /> Install the app
            </a>
          </div>
        </div>

        <div className="relative mx-auto w-72">
          <div className="relative rounded-[2.75rem] border-[10px] border-neutral-800 bg-paper text-ink-900 shadow-2xl shadow-orange-900/40">
            <div className="absolute top-0 left-1/2 h-6 w-28 -translate-x-1/2 rounded-b-2xl bg-neutral-800" />
            <div className="px-5 pt-3 pb-5">
              <div className="flex justify-between text-[11px] font-semibold">
                <span>9:41</span>
                <span className="flex items-end gap-0.5">
                  {[4, 6, 8, 10].map((h) => (
                    <span key={h} className="w-0.5 rounded-sm bg-ink-900" style={{ height: h }} />
                  ))}
                </span>
              </div>

              <div className="mt-6 flex items-center gap-2">
                <Robot className="w-9" />
                <div>
                  <p className="font-bold leading-tight">Jarvis</p>
                  <p className="text-[11px] text-ink-900/50">4 tasks today</p>
                </div>
              </div>

              <ul className="mt-5 flex flex-col gap-2">
                {MOCK_TODOS.map((t, i) => (
                  <li key={t.text} className="flex items-center gap-2.5 rounded-xl border border-ink-900/10 bg-white px-3 py-2.5 text-sm">
                    <span className={`h-4 w-4 shrink-0 rounded-md border-2 ${i === 3 ? "border-transparent bg-accent" : "border-ink-900/20"}`} />
                    <span className={`flex-1 font-medium ${i === 3 ? "text-ink-900/40 line-through" : ""}`}>{t.text}</span>
                    <span className={`rounded-full px-1.5 py-px text-[9px] font-bold uppercase ${t.style}`}>{t.tag}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-5 flex items-center gap-3 rounded-2xl bg-ink-900 p-3 text-white">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-linear-to-br from-accent-from to-accent-to">
                  <Icon name="download" className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-bold leading-tight">Install Jarvis</p>
                  <p className="text-[11px] text-white/60">Add to home screen</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
