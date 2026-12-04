"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Icon from "@/components/Icon";
import Robot from "@/components/Robot";
import TodoItem from "@/components/TodoItem";
import { ReadListButton } from "@/components/VoiceDemo";
import { createStore } from "@/lib/store";
import { addTodo, listSummary, removeTodo, SEED, setTodos, useTodos, type Todo } from "@/lib/todos";
import { useInstall } from "@/lib/useInstall";
import { useSpeaker } from "@/lib/useSpeaker";
import { useVoice } from "@/lib/useVoice";

type Profile = { name: string; speakBack: boolean };
const profileStore = createStore<Profile>("jarvis-profile", { name: "", speakBack: true });

export default function AppPage() {
  const [tab, setTab] = useState<"todos" | "profile">("todos");
  const [added, setAdded] = useState<Todo | null>(null);
  const todos = useTodos();
  const profile = profileStore.useStore();
  const { speakingId, speak } = useSpeaker();

  const voice = useVoice((text) => {
    const todo = addTodo(text);
    setAdded(todo);
    setTab("todos");
    if (profile.speakBack) speak("confirm", `Added: ${todo.text}`);
  });
  const listening = voice.state === "recording";

  useEffect(() => {
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);

  useEffect(() => {
    if (!added) return;
    const t = setTimeout(() => setAdded(null), 5000);
    return () => clearTimeout(t);
  }, [added]);

  const pending = todos.filter((t) => !t.done);
  const done = todos.filter((t) => t.done);

  return (
    <div className="flex min-h-dvh flex-col bg-paper-warm text-ink-900">
      <header className="sticky top-0 z-20 bg-paper-warm/90 px-5 pt-[max(env(safe-area-inset-top),1rem)] pb-3 backdrop-blur">
        <div className="mx-auto flex max-w-lg items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-white ring-1 ring-ink-900/5">
              <Robot head className="w-8" />
            </span>
            <div>
              <p className="text-xs text-ink-900/50">{profile.name ? `Hi, ${profile.name}` : "Jarvis"}</p>
              <h1 className="text-xl leading-tight font-bold">{tab === "todos" ? "Your TODOs" : "Profile"}</h1>
            </div>
          </div>
          {tab === "todos" && <ReadListButton speaking={speakingId === "all"} onClick={() => speak("all", listSummary(todos))} />}
        </div>
      </header>

      <main className="mx-auto w-full max-w-lg flex-1 px-5 pt-2 pb-40">
        <InstallBanner />
        {tab === "todos" ? (
          todos.length === 0 ? (
            <div className="flex flex-col items-center px-6 pt-16 text-center">
              <Robot className="w-28 animate-float-slow" />
              <p className="mt-6 text-lg font-bold">Nothing on your list</p>
              <p className="mt-1 text-ink-900/60">Tap the mic and say a task, like &ldquo;call mom tomorrow&rdquo;.</p>
            </div>
          ) : (
            <>
              <p className="mb-3 text-sm font-medium text-ink-900/50">{pending.length} pending</p>
              <ul className="flex flex-col gap-3">
                {pending.map((t) => (
                  <TodoItem key={t.id} todo={t} speaking={speakingId === t.id} onSpeak={() => speak(t.id, t.text)} />
                ))}
              </ul>
              {done.length > 0 && (
                <>
                  <p className="mt-8 mb-3 text-sm font-medium text-ink-900/50">Done · {done.length}</p>
                  <ul className="flex flex-col gap-3">
                    {done.map((t) => (
                      <TodoItem key={t.id} todo={t} speaking={speakingId === t.id} onSpeak={() => speak(t.id, t.text)} />
                    ))}
                  </ul>
                </>
              )}
            </>
          )
        ) : (
          <ProfileTab profile={profile} todos={todos} />
        )}
      </main>

      {/* Voice agent status, floats above the bottom bar */}
      <div className="pointer-events-none fixed inset-x-0 bottom-[calc(6.5rem+env(safe-area-inset-bottom))] z-30 px-5" aria-live="polite">
        <div className="mx-auto max-w-lg">
          {voice.state !== "idle" ? (
            <div className="glass-dark pointer-events-auto rounded-2xl px-4 py-3 text-center text-sm font-medium text-white">
              {listening ? "Listening… tap the mic when you're done" : <span className="shimmer-text">Whisper is transcribing…</span>}
            </div>
          ) : voice.error ? (
            <p role="alert" className="pointer-events-auto rounded-2xl bg-orange-100 px-4 py-3 text-sm text-orange-800">{voice.error}</p>
          ) : added ? (
            <div className="pointer-events-auto flex items-center gap-3 rounded-2xl bg-ink-900 px-4 py-3 text-sm text-white">
              <Icon name="check" className="h-4 w-4 shrink-0 text-accent" />
              <span className="min-w-0 flex-1 truncate">Added: {added.text}</span>
              <button
                type="button"
                onClick={() => {
                  removeTodo(added.id);
                  setAdded(null);
                }}
                className="font-semibold text-accent"
              >
                Undo
              </button>
            </div>
          ) : null}
        </div>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-ink-900/10 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur" aria-label="App">
        <div className="mx-auto grid h-20 max-w-lg grid-cols-3 items-center">
          <TabButton active={tab === "todos"} onClick={() => setTab("todos")} icon="check" label="TODOs" />
          <div className="flex justify-center">
            <button
              type="button"
              onClick={voice.toggle}
              disabled={voice.state === "transcribing"}
              aria-pressed={listening}
              aria-label={listening ? "Stop recording" : "Tap to speak a task"}
              className={`relative -mt-10 grid h-20 w-20 place-items-center rounded-full text-white shadow-xl ring-4 ring-paper-warm transition disabled:opacity-60 ${
                listening ? "mic-pulse bg-linear-to-br from-accent-from to-accent-to" : "bg-ink-900 active:scale-95"
              }`}
            >
              <Icon name={listening ? "stop" : "mic"} className="h-8 w-8" />
            </button>
          </div>
          <TabButton active={tab === "profile"} onClick={() => setTab("profile")} icon="user" label="Profile" />
        </div>
      </nav>
    </div>
  );
}

function TabButton({ active, onClick, icon, label }: { active: boolean; onClick: () => void; icon: "check" | "user"; label: string }) {
  return (
    <button type="button" onClick={onClick} aria-current={active ? "page" : undefined} className={`flex flex-col items-center gap-1 text-xs font-semibold ${active ? "text-ink-900" : "text-ink-900/40"}`}>
      <Icon name={icon} className="h-6 w-6" />
      {label}
      <span className={`h-1 w-1 rounded-full ${active ? "bg-accent" : "bg-transparent"}`} />
    </button>
  );
}

function InstallBanner() {
  const { installed, ios, canPrompt, install } = useInstall();
  const [dismissed, setDismissed] = useState(false);
  if (installed || dismissed || (!ios && !canPrompt)) return null;

  return (
    <div className="mb-5 flex items-start gap-3 rounded-2xl bg-ink-900 p-4 text-white">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-linear-to-br from-accent-from to-accent-to">
        <Icon name="download" className="h-5 w-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-bold">Install Jarvis</p>
        {ios ? (
          <p className="mt-0.5 text-sm text-white/70">
            Tap <Icon name="share" className="inline h-4 w-4 align-text-bottom text-accent" /> Share, then <b className="text-white">Add to Home Screen</b>.
          </p>
        ) : (
          <button type="button" onClick={install} className="mt-2 rounded-full bg-white px-4 py-1.5 text-sm font-semibold text-ink-900">
            Add to home screen
          </button>
        )}
      </div>
      <button type="button" onClick={() => setDismissed(true)} aria-label="Dismiss" className="text-white/60">
        <Icon name="close" className="h-5 w-5" />
      </button>
    </div>
  );
}

function ProfileTab({ profile, todos }: { profile: Profile; todos: Todo[] }) {
  const { installed, ios, canPrompt, install } = useInstall();
  const stats = [
    ["Pending", todos.filter((t) => !t.done).length],
    ["Done", todos.filter((t) => t.done).length],
    ["High", todos.filter((t) => !t.done && t.priority === "high").length],
  ] as const;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col items-center rounded-3xl bg-white p-6 ring-1 ring-ink-900/5">
        <span className="grid h-20 w-20 place-items-center rounded-full bg-linear-to-br from-accent-from to-accent-to text-3xl font-bold text-white">
          {profile.name ? profile.name[0].toUpperCase() : <Icon name="user" className="h-9 w-9" />}
        </span>
        <label htmlFor="name" className="sr-only">Your name</label>
        <input
          id="name"
          value={profile.name}
          onChange={(e) => profileStore.set((p) => ({ ...p, name: e.target.value }))}
          placeholder="Your name"
          maxLength={40}
          className="mt-4 w-full rounded-xl bg-paper-warm px-4 py-2.5 text-center text-lg font-bold outline-none focus:ring-2 focus:ring-accent"
        />
      </div>

      <div className="grid grid-cols-3 gap-3">
        {stats.map(([label, n]) => (
          <div key={label} className="rounded-2xl bg-white p-4 text-center ring-1 ring-ink-900/5">
            <p className="text-2xl font-bold">{n}</p>
            <p className="text-xs font-medium text-ink-900/50">{label}</p>
          </div>
        ))}
      </div>

      <div className="divide-y divide-ink-900/5 rounded-3xl bg-white ring-1 ring-ink-900/5">
        <label className="flex items-center justify-between gap-4 p-4">
          <span>
            <span className="block font-semibold">Speak confirmations</span>
            <span className="text-sm text-ink-900/50">Jarvis says each task it adds</span>
          </span>
          <input
            type="checkbox"
            checked={profile.speakBack}
            onChange={(e) => profileStore.set((p) => ({ ...p, speakBack: e.target.checked }))}
            className="h-6 w-6 accent-accent"
          />
        </label>
        <div className="flex items-center justify-between gap-4 p-4">
          <span>
            <span className="block font-semibold">Home screen app</span>
            <span className="text-sm text-ink-900/50">
              {installed ? "Installed" : ios ? "Share → Add to Home Screen" : canPrompt ? "Ready to install" : "Open in Chrome or Safari to install"}
            </span>
          </span>
          {!installed && canPrompt && (
            <button type="button" onClick={install} className="rounded-full bg-ink-900 px-4 py-2 text-sm font-semibold text-white">Install</button>
          )}
        </div>
        <button type="button" onClick={() => setTodos((ts) => ts.filter((t) => !t.done))} className="block w-full p-4 text-left font-semibold">
          Clear completed
        </button>
        <button
          type="button"
          onClick={() => confirm("Replace your list with the sample tasks?") && setTodos(() => SEED)}
          className="block w-full p-4 text-left font-semibold text-accent"
        >
          Reset to sample tasks
        </button>
      </div>

      <Link href="/" className="text-center text-sm font-medium text-ink-900/50 underline underline-offset-4">About Jarvis</Link>
    </div>
  );
}
