import Icon from "./Icon";

const STEPS = [
  { title: "Speak", body: "Tap the mic and say what's on your mind, as messy as it comes out." },
  { title: "AI cleans up", body: "Filler words vanish, repeats collapse, and priority and due date are detected from your words." },
  { title: "Edit if wrong", body: "Misheard a name? Tap edit and fix it. Your original transcript is kept for reference." },
  { title: "Listen back", body: "Hit “Read list” and Jarvis reads every pending task aloud, with due dates and priority." },
];

export default function HowItWorks() {
  return (
    <section id="how" className="bg-paper py-24 sm:py-32">
      <div className="mx-auto grid max-w-7xl gap-14 px-4 sm:px-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-28">
            <p className="text-sm font-semibold tracking-widest text-accent uppercase">How it works</p>
            <h2 className="mt-3 font-display text-4xl font-bold tracking-tight sm:text-5xl">From thought to task in four beats.</h2>
            <p className="mt-4 text-lg leading-relaxed text-ink-900/60">No forms, no fields, no keyboard. Just say it the way you&apos;d tell a friend.</p>
            <a href="#demo" className="mt-8 inline-flex items-center gap-2 font-semibold text-ink-900 underline decoration-accent decoration-2 underline-offset-4 hover:text-accent">
              Try it in the live demo <Icon name="arrow" className="h-4 w-4" />
            </a>
          </div>
        </div>

        <ol className="flex flex-col gap-5 lg:col-span-7">
          {STEPS.map((s, i) => (
            <li key={s.title} className="flex gap-5 rounded-3xl border border-ink-900/10 bg-white p-6 sm:p-7">
              <span
                className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl text-lg font-bold text-white ${
                  i % 2 ? "bg-linear-to-br from-neutral-700 to-ink-900" : "bg-linear-to-br from-accent-from to-accent-to"
                }`}
              >
                {String(i + 1).padStart(2, "0")}
              </span>
              <div>
                <h3 className="text-xl font-bold">{s.title}</h3>
                <p className="mt-1.5 leading-relaxed text-ink-900/60">{s.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
