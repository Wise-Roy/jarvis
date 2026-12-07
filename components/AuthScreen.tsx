"use client";

import { useState, type FormEvent } from "react";
import Robot from "@/components/Robot";
import { setSession } from "@/lib/session";

export function Splash() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-paper-warm text-ink-900" role="status" aria-label="Loading Jarvis">
      <Robot className="w-28 animate-float-slow" />
      <p className="mt-6 text-3xl font-black tracking-tight">Jarvis</p>
      <span className="mt-6 h-1 w-24 animate-pulse rounded-full bg-linear-to-r from-accent-from to-accent-to" />
    </div>
  );
}

const field = "w-full rounded-xl bg-paper-warm px-4 py-3 outline-none focus:ring-2 focus:ring-accent";

export default function AuthScreen() {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = Object.fromEntries(new FormData(e.currentTarget));
    setError("");
    setBusy(true);
    try {
      const res = await fetch(`/api/auth/${mode}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      const body = await res.json();
      if (res.ok) setSession(body);
      else setError(body.error ?? "Something went wrong. Try again.");
    } catch {
      setError("Can't reach the server right now.");
    } finally {
      setBusy(false);
    }
  };

  const signup = mode === "signup";
  return (
    <div className="flex min-h-dvh flex-col bg-paper-warm px-5 pt-[max(env(safe-area-inset-top),2rem)] pb-[max(env(safe-area-inset-bottom),2rem)] text-ink-900">
      <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center">
        <Robot className="mx-auto w-20" />
        <h1 className="mt-4 text-center text-2xl font-bold">{signup ? "Create your account" : "Welcome back"}</h1>
        <p className="mt-1 text-center text-sm text-ink-900/50">{signup ? "Your tasks, saved to your account" : "Log in to see your tasks"}</p>

        <form key={mode} onSubmit={submit} className="mt-6 flex flex-col gap-3 rounded-3xl bg-white p-5 ring-1 ring-ink-900/5">
          {signup && <input name="name" required maxLength={60} autoComplete="name" placeholder="Full name" aria-label="Full name" className={field} />}
          <input name="username" required maxLength={20} autoComplete="username" autoCapitalize="none" placeholder="Username" aria-label="Username" className={field} />
          {signup && (
            <>
              <input name="email" type="email" required autoComplete="email" placeholder="Email" aria-label="Email" className={field} />
              <input name="phone" type="tel" required pattern="\+?[0-9 ]{7,16}" title="Digits, optionally starting with +" autoComplete="tel" placeholder="Contact number" aria-label="Contact number" className={field} />
            </>
          )}
          <input name="password" type="password" required minLength={signup ? 8 : undefined} autoComplete={signup ? "new-password" : "current-password"} placeholder="Password" aria-label="Password" className={field} />

          {error && <p role="alert" className="rounded-xl bg-orange-100 px-4 py-2.5 text-sm text-orange-800">{error}</p>}

          <button type="submit" disabled={busy} className="mt-1 rounded-xl bg-ink-900 py-3 font-semibold text-white active:scale-[0.98] disabled:opacity-60">
            {busy ? "Please wait…" : signup ? "Create account" : "Log in"}
          </button>
        </form>

        <button
          type="button"
          onClick={() => {
            setMode(signup ? "login" : "signup");
            setError("");
          }}
          className="mt-5 text-center text-sm font-medium text-ink-900/60"
        >
          {signup ? "Already have an account? Log in" : "New here? Create an account"}
        </button>
      </div>
    </div>
  );
}
