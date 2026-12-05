import Icon, { type IconName } from "./Icon";

const FEATURES: { icon: IconName; tag: string; title: string; body: string; dark?: boolean }[] = [
  { icon: "mic", tag: "STT", title: "Speech-to-text capture", body: "Tap once and talk. Deepgram turns your voice into accurate text in a second or two, even with background noise." },
  { icon: "sparkles", tag: "AI", title: "AI transcript cleanup", body: "Ums, uhs and repeats disappear. Priority and due dates are pulled out of what you said automatically.", dark: true },
  { icon: "pencil", tag: "Edit", title: "Edit anything, anytime", body: "Jarvis misheard? Fix any task inline in a second. Your original words are kept alongside." },
  { icon: "speaker", tag: "TTS", title: "Natural text-to-speech", body: "Have your whole list, or one task, read back aloud while you cook, drive or get dressed.", dark: true },
  { icon: "chat", tag: "Intent", title: "Voice commands", body: "Say “urgent”, “tomorrow” or “Friday” and Jarvis understands what you mean." },
  { icon: "download", tag: "PWA", title: "Installable & offline", body: "Add it to your home screen. It loads instantly and keeps working when the signal drops.", dark: true },
];

export default function Features() {
  return (
    <section id="features" className="bg-paper py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold tracking-widest text-accent uppercase">Features</p>
          <h2 className="mt-3 font-display text-4xl font-bold tracking-tight sm:text-5xl">Everything between your voice and a done list.</h2>
          <p className="mt-4 text-lg leading-relaxed text-ink-900/60">Capture, clean, correct and listen. Four steps that used to take a notes app, a keyboard and your full attention.</p>
        </div>

        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <article key={f.title} className="group rounded-3xl border border-ink-900/10 bg-white p-7 transition duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-orange-100">
              <div className="flex items-center justify-between">
                <span className={`grid h-12 w-12 place-items-center rounded-2xl text-white ${f.dark ? "bg-linear-to-br from-neutral-700 to-ink-900" : "bg-linear-to-br from-accent-from to-accent-to"}`}>
                  <Icon name={f.icon} className="h-6 w-6" />
                </span>
                <span className="rounded-full bg-paper-warm px-2.5 py-1 text-xs font-bold tracking-wider text-ink-900/70">{f.tag}</span>
              </div>
              <h3 className="mt-6 text-xl font-bold">{f.title}</h3>
              <p className="mt-2 leading-relaxed text-ink-900/60">{f.body}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
