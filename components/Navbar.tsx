"use client";

import { useEffect, useState } from "react";
import Robot from "./Robot";
import Icon from "./Icon";

const LINKS = [
  ["Features", "#features"],
  ["Live demo", "#demo"],
  ["How it works", "#how"],
  ["PWA", "#pwa"],
];

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const dark = scrolled || open;

  return (
    <header className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${dark ? "glass-dark text-white" : "bg-transparent text-ink-900"}`}>
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <a href="#top" className="flex items-center gap-2.5 text-xl font-bold tracking-tight">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-paper-warm">
            <Robot head className="w-7" />
          </span>
          Jarvis
        </a>

        <ul className="hidden items-center gap-8 text-sm font-medium md:flex">
          {LINKS.map(([label, href]) => (
            <li key={href}>
              <a href={href} className="opacity-70 transition hover:opacity-100">{label}</a>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-2">
          <a
            href="/app"
            className={`hidden items-center gap-2 rounded-full bg-ink-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:-translate-y-0.5 sm:inline-flex ${dark ? "ring-1 ring-white/25" : ""}`}
          >
            Launch app <Icon name="arrow" className="h-4 w-4" />
          </a>
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            className="grid h-10 w-10 place-items-center rounded-full md:hidden"
          >
            <Icon name={open ? "close" : "menu"} className="h-6 w-6" />
          </button>
        </div>
      </nav>

      {open && (
        <div className="glass-dark px-4 pb-5 md:hidden">
          <ul className="flex flex-col gap-1 text-base font-medium">
            {LINKS.map(([label, href]) => (
              <li key={href}>
                <a href={href} onClick={() => setOpen(false)} className="block rounded-xl px-3 py-3 hover:bg-white/10">{label}</a>
              </li>
            ))}
          </ul>
          <a href="/app" onClick={() => setOpen(false)} className="mt-3 flex items-center justify-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-semibold text-ink-900">
            Launch app <Icon name="arrow" className="h-4 w-4" />
          </a>
        </div>
      )}
    </header>
  );
}
