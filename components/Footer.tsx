import Robot from "./Robot";

const COLUMNS: [string, [string, string][]][] = [
  ["Product", [["Features", "#features"], ["Live demo", "#demo"], ["How it works", "#how"], ["Install", "#pwa"]]],
  ["Use cases", [["Daily planning", "#demo"], ["Grocery lists", "#demo"], ["Work follow-ups", "#demo"], ["Hands-free notes", "#demo"]]],
  ["Resources", [["Deepgram speech-to-text", "https://developers.deepgram.com/docs/pre-recorded-audio"], ["PWA guide", "https://web.dev/explore/progressive-web-apps"], ["Text-to-speech", "https://developer.mozilla.org/docs/Web/API/SpeechSynthesis"]]],
];

export default function Footer() {
  return (
    <footer className="border-t border-ink-900/5 bg-paper-warm">
      <div className="mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <a href="#top" className="flex items-center gap-2.5 text-2xl font-bold tracking-tight">
            <Robot className="w-10" /> Jarvis
          </a>
          <p className="mt-4 max-w-sm leading-relaxed text-ink-900/60">The voice-first TODO assistant that lives in your browser.</p>
          <span className="mt-5 inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-semibold ring-1 ring-ink-900/10">
            <span className="h-2 w-2 rounded-full bg-accent" /> Your tasks stay on your device
          </span>
        </div>

        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-7">
          {COLUMNS.map(([title, links]) => (
            <div key={title}>
              <h3 className="text-sm font-bold">{title}</h3>
              <ul className="mt-4 flex flex-col gap-3 text-sm text-ink-900/60">
                {links.map(([label, href]) => (
                  <li key={label}>
                    <a href={href} className="hover:text-accent" {...(href.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})}>
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 border-t border-ink-900/10 px-4 py-6 text-sm text-ink-900/50 sm:flex-row sm:px-6">
        <p>© 2026 Jarvis. All rights reserved.</p>
        <p className="flex items-center gap-1.5">
          Made with
          <span className="flex gap-1" aria-label="love">
            <span className="h-2 w-2 rounded-full bg-ink-900" />
            <span className="h-2 w-2 rounded-full bg-accent" />
            <span className="h-2 w-2 rounded-full bg-paper-cream ring-1 ring-ink-900/15" />
          </span>
          for voice-first humans
        </p>
      </div>
    </footer>
  );
}
