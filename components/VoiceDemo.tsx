"use client";

import { useState } from "react";
import { addTodo, listSummary, useTodos } from "@/lib/todos";
import { useSpeaker } from "@/lib/useSpeaker";
import { useVoice } from "@/lib/useVoice";
import Icon from "./Icon";
import TodoItem from "./TodoItem";

const EXAMPLES = ["remind me to ship the API Friday urgent", "um call mom tomorrow no rush"];

export default function VoiceDemo() {
  const todos = useTodos();
  const [transcript, setTranscript] = useState("");
  const { speakingId, speak } = useSpeaker();
  const voice = useVoice((text) => setTranscript((t) => `${t} ${text}`.trim()));
  const listening = voice.state === "recording";

  const add = () => {
    if (!transcript.trim()) return;
    addTodo(transcript.trim());
    setTranscript("");
  };

  const pendingCount = todos.filter((t) => !t.done).length;

  return (
    <section id="demo" className="bg-paper-warm py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold tracking-widest text-accent uppercase">Live demo</p>
          <h2 className="mt-3 font-display text-4xl font-bold tracking-tight sm:text-5xl">Talk to Jarvis. Right here.</h2>
          <p className="mt-4 text-lg leading-relaxed text-ink-900/60">
            Tap the mic, say a task, and watch it get cleaned up. Your list stays on your device.
          </p>
        </div>

        <div className="mt-14 grid gap-6 lg:grid-cols-2">
          {/* Voice capture */}
          <div className="flex flex-col rounded-3xl border border-ink-900/10 bg-white p-6 sm:p-8">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold">Voice capture</h3>
              <span className={`flex items-center gap-2 text-sm font-medium ${voice.state !== "idle" ? "text-accent" : "text-ink-900/50"}`}>
                <span className={`h-2 w-2 rounded-full ${voice.state !== "idle" ? "animate-ping bg-accent" : "bg-ink-900/30"}`} />
                {listening ? "Listening…" : voice.state === "transcribing" ? "Transcribing…" : "Idle"}
              </span>
            </div>

            <div className="my-10 flex flex-col items-center gap-4">
              <button
                type="button"
                onClick={voice.toggle}
                disabled={voice.state === "transcribing"}
                aria-pressed={listening}
                aria-label={listening ? "Stop recording" : "Start recording"}
                className={`relative grid h-28 w-28 place-items-center rounded-full text-white transition disabled:cursor-wait disabled:opacity-60 ${
                  listening ? "mic-pulse bg-linear-to-br from-accent-from to-accent-to" : "bg-ink-900 hover:scale-105"
                }`}
              >
                <Icon name={listening ? "stop" : "mic"} className="h-10 w-10" />
              </button>
              <p className="text-sm text-ink-900/50">{listening ? "Tap to stop" : "Tap to speak"}</p>
            </div>

            {voice.error && (
              <p role="alert" className="mb-4 rounded-2xl bg-orange-50 px-4 py-3 text-sm text-orange-800">{voice.error}</p>
            )}

            <label htmlFor="transcript" className="text-xs font-semibold tracking-wider text-ink-900/50 uppercase">Transcript</label>
            <div className="mt-2 rounded-2xl border border-ink-900/10 bg-paper-warm p-4 focus-within:border-accent">
              <textarea
                id="transcript"
                rows={3}
                value={transcript}
                onChange={(e) => setTranscript(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    add();
                  }
                }}
                placeholder="Say or type something like “remind me to ship the API Friday urgent”"
                className="w-full resize-none bg-transparent text-lg outline-none placeholder:text-ink-900/35"
              />
              {voice.state === "transcribing" && <p className="shimmer-text text-lg">Transcribing…</p>}
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              {transcript.trim() ? (
                <button type="button" onClick={add} className="inline-flex items-center gap-2 rounded-full bg-ink-900 px-5 py-3 text-sm font-semibold text-white transition hover:-translate-y-0.5">
                  <Icon name="sparkles" className="h-4 w-4 text-accent" /> Add to TODO list
                </button>
              ) : (
                <>
                  <span className="text-xs text-ink-900/50">Try:</span>
                  {EXAMPLES.map((ex) => (
                    <button key={ex} type="button" onClick={() => setTranscript(ex)} className="rounded-full border border-ink-900/10 px-3 py-1.5 text-xs font-medium text-ink-900/70 hover:border-accent hover:text-accent">
                      &ldquo;{ex}&rdquo;
                    </button>
                  ))}
                </>
              )}
            </div>
          </div>

          {/* TODO list */}
          <div className="flex flex-col rounded-3xl border border-ink-900/10 bg-white p-6 sm:p-8">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-bold">Your TODOs</h3>
                <p className="text-sm text-ink-900/50">{pendingCount} pending</p>
              </div>
              <ReadListButton speaking={speakingId === "all"} onClick={() => speak("all", listSummary(todos))} />
            </div>

            <ul className="mt-6 flex flex-col gap-3">
              {todos.length === 0 && <li className="rounded-2xl border border-dashed border-ink-900/15 p-8 text-center text-ink-900/50">No tasks yet. Say one!</li>}
              {todos.map((t) => (
                <TodoItem key={t.id} todo={t} speaking={speakingId === t.id} onSpeak={() => speak(t.id, t.text)} />
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

export function ReadListButton({ speaking, onClick, compact = false }: { speaking: boolean; onClick: () => void; compact?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={speaking}
      aria-label={compact ? (speaking ? "Stop reading" : "Read list aloud") : undefined}
      className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-linear-to-r from-accent-from to-accent-to text-sm font-semibold text-white shadow-md shadow-orange-200 ${
        compact ? "h-10 w-10" : "px-5 py-2.5"
      }`}
    >
      {speaking ? (
        <span className="flex h-4 items-end gap-0.5" aria-hidden="true">
          {[0, 1, 2, 3, 4].map((i) => (
            <span key={i} className="eq-bar bg-white!" style={{ animationDelay: `${i * 0.12}s` }} />
          ))}
        </span>
      ) : (
        <Icon name="speaker" className="h-4 w-4" />
      )}
      {!compact && (speaking ? "Stop" : "Read list")}
    </button>
  );
}
