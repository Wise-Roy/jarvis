"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import AuthScreen, { Splash } from "@/components/AuthScreen";
import ClarityTab from "@/components/Clarity";
import LearningTab, { StreakButton } from "@/components/Learning";
import OutreachTab from "@/components/Outreach";
import PPTab from "@/components/PP";
import Icon, { type IconName } from "@/components/Icon";
import Robot from "@/components/Robot";
import TodoItem from "@/components/TodoItem";
import { ReadListButton } from "@/components/VoiceDemo";
import { createStore } from "@/lib/store";
import { setSession, useSession, type User } from "@/lib/session";
import { addQuestion } from "@/lib/clarity";
import { startSync, stopSync } from "@/lib/sync";
import { addTodo, listSummary, removeTodo, SEED, setTodos, useTodos, type Todo } from "@/lib/todos";
import { registerSW } from "@/lib/registerSW";
import { useInboxSync, type SyncStatus } from "@/lib/useInboxSync";
import { useInstall } from "@/lib/useInstall";
import { useSpeaker } from "@/lib/useSpeaker";
import { useVoice } from "@/lib/useVoice";
import { isFemale, pickVoice, useVoices } from "@/lib/voices";

type Profile = { speakBack: boolean; syncKey?: string; voiceURI?: string };
const profileStore = createStore<Profile>("jarvis-profile", { speakBack: true, syncKey: "" });

const TITLES = { todos: "Your TODOs", clarity: "Clarity", outreach: "Outreach", learning: "Learning", pp: "Productivity Progress", profile: "Profile" };

const SYNC_LABEL: Record<SyncStatus, string> = {
  off: "Paste the key from your server to receive Siri tasks",
  ok: "Connected. Siri tasks appear when you open Jarvis",
  "bad-key": "That key doesn't match the server",
  offline: "Can't reach the server right now",
};

// Splash on open (the saved session loads from localStorage meanwhile), then login, then the app.
export default function AppPage() {
  const session = useSession();
  const [splashDone, setSplashDone] = useState(false);

  useEffect(() => {
    registerSW();
    const t = setTimeout(() => setSplashDone(true), 1200);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (session) startSync(session);
  }, [session]);

  if (!splashDone) return <Splash />;
  if (!session) return <AuthScreen />;
  return <TodoApp user={session.user} />;
}

function TodoApp({ user }: { user: User }) {
  const [tab, setTab] = useState<keyof typeof TITLES>("todos");
  const [openQuestion, setOpenQuestion] = useState<string | null>(null);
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

  // Clarity's own mic: a spoken question opens straight into its thread, ready for typed answers.
  const ask = useVoice((text) => {
    setTab("clarity");
    setOpenQuestion(addQuestion(text).id);
  });
  const asking = ask.state === "recording";
  // One mic floats bottom-left, per tab: tasks on TODOs, questions on Clarity. A recording in progress keeps its own mic on screen.
  const mic = voice.state !== "idle" ? voice : ask.state !== "idle" ? ask : tab === "todos" ? voice : tab === "clarity" ? ask : null;

  const syncStatus = useInboxSync(profile.syncKey ?? "", (todo) => {
    setAdded(todo);
    setTab("todos");
  });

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
        <div className="mx-auto grid max-w-lg grid-cols-[6rem_1fr_6rem] items-center gap-2">
          <div className="flex items-center gap-1.5">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-paper-warm">
              <Robot head className="w-8" />
            </span>
            <StreakButton />
          </div>
          <h1 className="truncate text-center text-lg font-bold">{TITLES[tab]}</h1>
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

      <main className="mx-auto w-full max-w-lg flex-1 px-5 pt-4 pb-44">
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
        ) : tab === "clarity" ? (
          <ClarityTab openId={openQuestion} onOpen={setOpenQuestion} />
        ) : tab === "outreach" ? (
          <OutreachTab />
        ) : tab === "learning" ? (
          <LearningTab voiceURI={profile.voiceURI} />
        ) : tab === "pp" ? (
          <PPTab />
        ) : (
          <ProfileTab user={user} profile={profile} todos={todos} syncStatus={syncStatus} previewing={speakingId === "preview"} onPreview={() => speak("preview", `Hi ${user.name}, I am Jarvis. You have ${todos.filter((t) => !t.done).length} tasks pending.`)} />
        )}
      </main>

      {/* Voice agent status, floats above the bottom bar */}
      <div className="pointer-events-none fixed inset-x-0 bottom-[calc(6.5rem+env(safe-area-inset-bottom))] z-30 px-5" aria-live="polite">
        <div className="mx-auto flex max-w-lg items-end gap-3">
          {mic && (
            <button
              type="button"
              onClick={mic.toggle}
              disabled={mic.state === "transcribing"}
              aria-pressed={mic.state === "recording"}
              aria-label={mic.state === "recording" ? "Stop recording" : mic === voice ? "Speak a task" : "Ask a question"}
              className={`pointer-events-auto grid h-16 w-16 shrink-0 place-items-center rounded-full shadow-xl ring-4 ring-paper-warm transition disabled:opacity-60 ${
                mic.state === "recording" ? "mic-pulse bg-linear-to-br from-accent-from to-accent-to text-white" : mic === voice ? "bg-ink-900 text-white active:scale-95" : "bg-white text-accent active:scale-95"
              }`}
            >
              <Icon name={mic.state === "recording" ? "stop" : mic === voice ? "mic" : "brain"} className="h-7 w-7" />
            </button>
          )}
          <div className="min-w-0 flex-1">
            {ask.state !== "idle" ? (
              <div className="glass-dark pointer-events-auto rounded-2xl px-4 py-3 text-center text-sm font-medium text-white">
                {asking ? "Ask your question… tap the mic when you're done" : <span className="shimmer-text">Transcribing…</span>}
              </div>
            ) : ask.error ? (
              <p role="alert" className="pointer-events-auto rounded-2xl bg-orange-100 px-4 py-3 text-sm text-orange-800">{ask.error}</p>
            ) : voice.state !== "idle" ? (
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
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-30 bg-linear-to-r from-accent-from to-accent-to pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_rgb(232_93_4/0.25)]" aria-label="App">
        <div className="mx-auto grid h-20 max-w-lg grid-cols-6 items-center">
          <TabButton active={tab === "todos"} onClick={() => setTab("todos")} icon="list" label="TODOs" />
          <TabButton
            active={tab === "clarity"}
            onClick={() => {
              setTab("clarity");
              setOpenQuestion(null);
            }}
            icon="brain"
            label="Clarity"
          />
          <TabButton active={tab === "outreach"} onClick={() => setTab("outreach")} icon="target" label="Outreach" />
          <TabButton active={tab === "learning"} onClick={() => setTab("learning")} icon="book" label="Learning" />
          <TabButton active={tab === "pp"} onClick={() => setTab("pp")} icon="chart" label="PP" />
          <TabButton active={tab === "profile"} onClick={() => setTab("profile")} icon="user" label="Profile" />
        </div>
      </nav>
    </div>
  );
}

function TabButton({ active, onClick, icon, label }: { active: boolean; onClick: () => void; icon: IconName; label: string }) {
  return (
    <div className="flex justify-center">
      <button
        type="button"
        onClick={onClick}
        aria-current={active ? "page" : undefined}
        className={`flex flex-col items-center gap-1 rounded-2xl px-2 py-2 text-xs font-semibold transition ${
          active ? "bg-white text-ink-900 shadow-md" : "text-white/80 hover:text-white"
        }`}
      >
        <Icon name={icon} className="h-6 w-6" />
        {label}
      </button>
    </div>
  );
}

function ProfileTab({ user, profile, todos, syncStatus, previewing, onPreview }: { user: User; profile: Profile; todos: Todo[]; syncStatus: SyncStatus; previewing: boolean; onPreview: () => void }) {
  const name = user.name;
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
          {name ? name[0].toUpperCase() : <Icon name="user" className="h-9 w-9" />}
        </span>
        <p className="mt-4 text-lg font-bold">{name}</p>
        <p className="text-sm text-ink-900/50">@{user.username}</p>
        <p className="mt-2 text-sm text-ink-900/70">{user.email} · {user.phone}</p>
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
          <span className="text-sm text-ink-900/50">{voices.length ? "Used when Jarvis reads tasks aloud and for vocabulary" : "No voices available in this browser"}</span>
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
        <button type="button" onClick={async () => (await stopSync()) && setSession(null)} className="block w-full p-4 text-left font-semibold text-orange-700">
          Log out
        </button>
      </div>

      <Link href="/" className="text-center text-sm font-medium text-ink-900/50 underline underline-offset-4">About Jarvis</Link>
    </div>
  );
}
