"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Icon from "@/components/Icon";
import Robot from "@/components/Robot";
import TodoItem from "@/components/TodoItem";
import { ReadListButton } from "@/components/VoiceDemo";
import { createStore } from "@/lib/store";
import { addTodo, listSummary, removeTodo, SEED, setTodos, useTodos, type Todo } from "@/lib/todos";
import { registerSW } from "@/lib/registerSW";
import { useInboxSync, type SyncStatus } from "@/lib/useInboxSync";
import { useInstall } from "@/lib/useInstall";
import { useSpeaker } from "@/lib/useSpeaker";
import { useVoice } from "@/lib/useVoice";
import { isFemale, pickVoice, useVoices } from "@/lib/voices";

type Profile = { name: string; speakBack: boolean; syncKey?: string; voiceURI?: string };
const profileStore = createStore<Profile>("jarvis-profile", { name: "", speakBack: true, syncKey: "" });

const SYNC_LABEL: Record<SyncStatus, string> = {
  off: "Paste the key from your server to receive Siri tasks",
  ok: "Connected. Siri tasks appear when you open Jarvis",
  "bad-key": "That key doesn't match the server",
  offline: "Can't reach the server right now",
};

export default function AppPage() {
  const [tab, setTab] = useState<"todos" | "profile">("todos");
  const [added, setAdded] = useState<Todo | null>(null);
  const [reloading, setReloading] = useState(false);

  // Installed PWAs have no browser reload button: grab a fresh service worker, then reload (also re-pulls the Siri inbox).
  const reload = async () => {
    setReloading(true);
    try {
      await (await navigator.serviceWorker?.getRegistration())?.update();
    } catch {}
    window.location.reload();
  };
  const todos = useTodos();
  const profile = profileStore.useStore();
  const { speakingId, speak } = useSpeaker(profile.voiceURI);

  const voice = useVoice((text) => {
    const todo = addTodo(text);
    setAdded(todo);
    setTab("todos");
    if (profile.speakBack) speak("confirm", `Added: ${todo.text}`);
  });
  const listening = voice.state === "recording";

  const syncStatus = useInboxSync(profile.syncKey ?? "", (todo) => {
    setAdded(todo);
    setTab("todos");
  });

  useEffect(() => {
    registerSW();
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
      <header className="sticky top-0 z-20 border-b border-ink-900/10 bg-white px-5 pt-[max(env(safe-area-inset-top),0.75rem)] pb-3">
        <div className="mx-auto grid max-w-lg grid-cols-[5.5rem_1fr_5.5rem] items-center gap-2">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-paper-warm">
            <Robot head className="w-8" />
          </span>
          <h1 className="truncate text-center text-lg font-bold">{tab === "todos" ? "Your TODOs" : "Profile"}</h1>
          <div className="flex justify-end gap-1.5">
            <button
              type="button"
              onClick={reload}
              disabled={reloading}
              aria-label="Fetch latest changes"
              className="grid h-10 w-10 place-items-center rounded-full bg-paper-warm text-ink-900 ring-1 ring-ink-900/10 active:scale-95"
            >
              <Icon name="refresh" className={`h-5 w-5 ${reloading ? "animate-spin" : ""}`} />
            </button>
            {tab === "todos" && <ReadListButton compact speaking={speakingId === "all"} onClick={() => speak("all", listSummary(todos))} />}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-lg flex-1 px-5 pt-4 pb-40">
        {tab === "todos" ? (
          todos.length === 0 ? (
            <div className="flex min-h-[calc(100dvh-16rem)] flex-col items-center justify-center px-6 text-center">
              <Robot className="w-28 animate-float-slow" />
              <p className="mt-6 text-2xl font-bold">What&apos;s on your mind?</p>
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
          <ProfileTab profile={profile} todos={todos} syncStatus={syncStatus} previewing={speakingId === "preview"} onPreview={() => speak("preview", `Hi${profile.name ? ` ${profile.name}` : ""}, I am Jarvis. You have ${todos.filter((t) => !t.done).length} tasks pending.`)} />
        )}
      </main>

      {/* Voice agent status, floats above the bottom bar */}
      <div className="pointer-events-none fixed inset-x-0 bottom-[calc(6.5rem+env(safe-area-inset-bottom))] z-30 px-5" aria-live="polite">
        <div className="mx-auto max-w-lg">
          {voice.state !== "idle" ? (
            <div className="glass-dark pointer-events-auto rounded-2xl px-4 py-3 text-center text-sm font-medium text-white">
              {listening ? "Listening… tap the mic when you're done" : <span className="shimmer-text">Transcribing…</span>}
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

      <nav className="fixed inset-x-0 bottom-0 z-30 bg-linear-to-r from-accent-from to-accent-to pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_rgb(232_93_4/0.25)]" aria-label="App">
        <div className="mx-auto grid h-20 max-w-lg grid-cols-3 items-center">
          <TabButton active={tab === "todos"} onClick={() => setTab("todos")} icon="list" label="TODOs" />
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

function TabButton({ active, onClick, icon, label }: { active: boolean; onClick: () => void; icon: "list" | "user"; label: string }) {
  return (
    <div className="flex justify-center">
      <button
        type="button"
        onClick={onClick}
        aria-current={active ? "page" : undefined}
        className={`flex flex-col items-center gap-1 rounded-2xl px-5 py-2 text-xs font-semibold transition ${
          active ? "bg-white text-ink-900 shadow-md" : "text-white/80 hover:text-white"
        }`}
      >
        <Icon name={icon} className="h-6 w-6" />
        {label}
      </button>
    </div>
  );
}

function ProfileTab({ profile, todos, syncStatus, previewing, onPreview }: { profile: Profile; todos: Todo[]; syncStatus: SyncStatus; previewing: boolean; onPreview: () => void }) {
  const voices = useVoices();
  const current = pickVoice(voices, profile.voiceURI);
  const female = voices.filter(isFemale);
  const others = voices.filter((v) => !isFemale(v));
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
        <div className="p-4">
          <label htmlFor="voice" className="block font-semibold">Reading voice</label>
          <span className="text-sm text-ink-900/50">{voices.length ? "Used when Jarvis reads tasks aloud" : "No voices available in this browser"}</span>
          {voices.length > 0 && (
            <div className="mt-2 flex gap-2">
              <select
                id="voice"
                value={current?.voiceURI ?? ""}
                onChange={(e) => profileStore.set((p) => ({ ...p, voiceURI: e.target.value }))}
                className="min-w-0 flex-1 rounded-xl bg-paper-warm px-3 py-2.5 text-sm font-medium outline-none focus:ring-2 focus:ring-accent"
              >
                {female.length > 0 && (
                  <optgroup label="Female voices">
                    {female.map((v) => (
                      <option key={v.voiceURI} value={v.voiceURI}>{v.name} ({v.lang})</option>
                    ))}
                  </optgroup>
                )}
                {others.length > 0 && (
                  <optgroup label="Other voices">
                    {others.map((v) => (
                      <option key={v.voiceURI} value={v.voiceURI}>{v.name} ({v.lang})</option>
                    ))}
                  </optgroup>
                )}
              </select>
              <button
                type="button"
                onClick={onPreview}
                aria-pressed={previewing}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-ink-900 px-4 text-sm font-semibold text-white"
              >
                <Icon name={previewing ? "stop" : "speaker"} className="h-4 w-4" />
                {previewing ? "Stop" : "Listen"}
              </button>
            </div>
          )}
        </div>
        <div className="p-4">
          <label htmlFor="sync-key" className="block font-semibold">Siri sync key</label>
          <span className={`text-sm ${syncStatus === "bad-key" || syncStatus === "offline" ? "text-orange-700" : "text-ink-900/50"}`}>{SYNC_LABEL[syncStatus]}</span>
          <input
            id="sync-key"
            type="password"
            autoComplete="off"
            value={profile.syncKey ?? ""}
            onChange={(e) => profileStore.set((p) => ({ ...p, syncKey: e.target.value.trim() }))}
            placeholder="JARVIS_TOKEN"
            className="mt-2 w-full rounded-xl bg-paper-warm px-4 py-2.5 font-mono text-sm outline-none focus:ring-2 focus:ring-accent"
          />
        </div>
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
