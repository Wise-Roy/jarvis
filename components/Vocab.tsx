"use client";

import { useState, useSyncExternalStore } from "react";
import Icon, { type IconName } from "@/components/Icon";
import { BackButton } from "@/components/Learning";
import type { Module, Word } from "@/lib/learning";
import { localDay } from "@/lib/streak";
import { useSpeaker } from "@/lib/useSpeaker";
import { learnedCount, progressFor, saveWord, useVocab, useVocabSyncing, vocabDays, type DayState, type VocabDay } from "@/lib/vocab";
import { pickVocabVoice } from "@/lib/voices";

type View = { screen: "days" } | { screen: "day"; dayNumber: number } | { screen: "revise" };

const RATE = { normal: 0.95, slow: 0.65 };
const STATE_ICON: Record<DayState, { icon: IconName; className: string; label: string }> = {
  completed: { icon: "checkCircle", className: "text-emerald-600", label: "Completed" },
  current: { icon: "playCircle", className: "text-accent", label: "Current" },
  locked: { icon: "lock", className: "text-ink-900/25", label: "Locked" },
};

// Without speechSynthesis the Listen buttons are hidden; the respelling stays as the pronunciation guide.
const useCanSpeak = () => useSyncExternalStore(() => () => {}, () => "speechSynthesis" in window, () => false);

export function VocabModule({ module: m, voiceURI, onBack }: { module: Module; voiceURI?: string; onBack: () => void }) {
  const progress = useVocab();
  const [view, setView] = useState<View>({ screen: "days" });
  const words = m.words ?? [];
  const days = vocabDays(words, progress, localDay());
  const day = view.screen === "day" ? days.find((d) => d.dayNumber === view.dayNumber) : undefined;
  const toDays = () => setView({ screen: "days" });

  if (day && day.state !== "locked") return <DayScreen key={day.dayNumber} day={day} voiceURI={voiceURI} onBack={toDays} />;
  if (view.screen === "revise") return <ReviseScreen words={words} onBack={toDays} />;

  return (
    <div className="flex flex-col gap-4">
      <BackButton label="All modules" onClick={onBack} />
      <div className="rounded-3xl bg-ink-900 p-5 text-white">
        <div className="flex items-start justify-between gap-3">
          <Icon name="bookA" className="h-6 w-6 text-accent" />
          <button type="button" onClick={() => setView({ screen: "revise" })} className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-sm font-semibold active:bg-white/20">
            <Icon name="repeat" className="h-4 w-4" />
            Revise
          </button>
        </div>
        <p className="mt-3 text-xl font-bold break-words">{m.name}</p>
        <p className="mt-1 text-sm text-white/60">{learnedCount(words, progress)} / {words.length} words</p>
      </div>
      {!days.length ? (
        <p className="rounded-2xl border border-dashed border-ink-900/15 px-4 py-5 text-center text-sm text-ink-900/40">No words in this module yet</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {days.map((d, i) => {
            const s = STATE_ICON[d.state];
            const prev = days[i - 1];
            const hint = d.state === "current" ? "Today" : d.state === "locked" && prev?.completedOn ? "Unlocks tomorrow" : d.state === "locked" ? `Finish day ${prev?.dayNumber} first` : null;
            return (
              <li key={d.dayNumber}>
                <button
                  type="button"
                  disabled={d.state === "locked"}
                  onClick={() => setView({ screen: "day", dayNumber: d.dayNumber })}
                  className={`flex w-full items-center gap-3 rounded-2xl bg-white p-3 text-left active:scale-[0.99] disabled:active:scale-100 ${d.state === "current" ? "ring-2 ring-accent" : "ring-1 ring-ink-900/5"}`}
                >
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-paper-warm text-sm font-bold">{d.dayNumber}</span>
                  <span className="min-w-0 flex-1">
                    <span className={`block truncate font-semibold ${d.state === "locked" ? "text-ink-900/40" : ""}`}>
                      {d.state === "locked" ? `Day ${d.dayNumber}` : d.words.map((w) => w.word).join(" · ")}
                    </span>
                    {hint && <span className={`mt-0.5 block text-xs font-semibold ${d.state === "current" ? "text-accent" : "text-ink-900/40"}`}>{hint}</span>}
                  </span>
                  <Icon name={s.icon} className={`h-6 w-6 shrink-0 ${s.className}`} />
                  <span className="sr-only">{s.label}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function DayScreen({ day, voiceURI, onBack }: { day: VocabDay; voiceURI?: string; onBack: () => void }) {
  const progress = useVocab();
  const syncing = useVocabSyncing();
  const canSpeak = useCanSpeak();
  const [slow, setSlow] = useState(false);
  const { speakingId, speak } = useSpeaker(voiceURI, pickVocabVoice);
  const listen = (id: string, text: string) => speak(id, text, slow ? RATE.slow : RATE.normal);

  return (
    <div className="flex flex-col gap-4">
      <BackButton label="All days" onClick={onBack} />
      <div className="rounded-3xl bg-ink-900 p-5 text-white">
        <div className="flex items-start justify-between gap-3">
          <p className="text-sm font-semibold text-accent">Day {day.dayNumber}</p>
          {canSpeak && (
            <button
              type="button"
              onClick={() => setSlow((s) => !s)}
              aria-pressed={slow}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold ${slow ? "bg-accent text-white" : "bg-white/10"}`}
            >
              <Icon name="turtle" className="h-4 w-4" />
              Slow
            </button>
          )}
        </div>
        <h2 className="mt-2 text-xl font-bold">{day.words.length} new words</h2>
        <p className="mt-2 text-xs text-white/50" aria-live="polite">
          {day.state === "completed" ? "Completed · " : "Learn each word and write your own sentence · "}
          {syncing ? "Syncing…" : "Saved"}
        </p>
      </div>

      {day.words.map((w) => {
        const p = progressFor(progress, w.id);
        return (
          <article key={w.id} className="flex flex-col gap-3 rounded-3xl bg-white p-4 ring-1 ring-ink-900/5">
            <div className="flex items-start gap-3">
              <div className="min-w-0 flex-1">
                <h3 className="text-2xl font-bold break-words">{w.word}</h3>
                <p className="mt-0.5 text-sm text-ink-900/50">
                  <span className="italic">{w.partOfSpeech}</span> · <span className="font-semibold tracking-wide text-ink-900/70">{w.pronunciation}</span>
                </p>
              </div>
              {canSpeak && <ListenButton label={`Listen to ${w.word}`} active={speakingId === w.id} onClick={() => listen(w.id, w.word)} big />}
            </div>
            <p className="rounded-xl bg-paper-warm px-4 py-3">{w.meaning}</p>
            <ol className="flex flex-col gap-1">
              {w.examples.map((ex, i) => (
                <li key={i} className="flex items-center gap-2">
                  <span className="min-w-0 flex-1 text-sm text-ink-900/80">“{ex}”</span>
                  {canSpeak && <ListenButton label={`Listen to example ${i + 1}`} active={speakingId === `${w.id}-${i}`} onClick={() => listen(`${w.id}-${i}`, ex)} />}
                </li>
              ))}
            </ol>
            <div>
              <label htmlFor={`sentence-${w.id}`} className="mb-2 flex items-center gap-2 px-1 text-sm font-semibold">
                <Icon name="pencil" className="h-4 w-4 text-accent" />
                Write your own sentence
              </label>
              <textarea
                id={`sentence-${w.id}`}
                value={p?.sentence ?? ""}
                onChange={(e) => saveWord(w.id, { sentence: e.target.value }, day.words)}
                rows={2}
                maxLength={500}
                placeholder={`Use “${w.word}” in a sentence from your day`}
                className="w-full resize-none rounded-xl bg-paper-warm px-4 py-3 outline-none focus:ring-2 focus:ring-accent"
              />
            </div>
            <button
              type="button"
              onClick={() => saveWord(w.id, { learned: !p?.learned }, day.words)}
              aria-pressed={!!p?.learned}
              className={`inline-flex w-full items-center justify-center gap-2 rounded-xl py-3 font-semibold ${p?.learned ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20" : "bg-ink-900 text-white"}`}
            >
              <Icon name={p?.learned ? "checkCircle" : "check"} className="h-5 w-5" />
              {p?.learned ? "Learned" : "Mark as learned"}
            </button>
          </article>
        );
      })}

      <p className="text-center text-sm text-ink-900/50">
        {day.state === "completed" ? "Day complete. It counts toward your streak." : "Mark both words learned and write both sentences to complete the day."}
      </p>
    </div>
  );
}

function ListenButton({ label, active, onClick, big }: { label: string; active: boolean; onClick: () => void; big?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={active}
      className={`grid shrink-0 place-items-center rounded-full ${big ? "h-11 w-11" : "h-9 w-9"} ${active ? "bg-accent text-white" : "bg-paper-warm text-ink-900/70"}`}
    >
      <Icon name="speaker" className={big ? "h-5 w-5" : "h-4 w-4"} />
    </button>
  );
}

function ReviseScreen({ words, onBack }: { words: Word[]; onBack: () => void }) {
  const progress = useVocab();
  const [query, setQuery] = useState("");
  const [cards, setCards] = useState(false);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const q = query.trim().toLowerCase();
  const learned = words.filter((w) => progressFor(progress, w.id)?.learned && (!q || w.word.toLowerCase().includes(q) || w.meaning.toLowerCase().includes(q)));
  const card = learned[Math.min(index, learned.length - 1)];
  const go = (dir: -1 | 1) => {
    setIndex((i) => (Math.min(i, learned.length - 1) + dir + learned.length) % learned.length);
    setRevealed(false);
  };

  return (
    <div className="flex flex-col gap-4">
      <BackButton label="All days" onClick={onBack} />
      <div className="flex items-center gap-2">
        <Icon name="repeat" className="h-5 w-5 text-accent" />
        <h2 className="flex-1 font-bold">Revise</h2>
        <div className="flex rounded-full bg-white p-1 text-sm font-semibold ring-1 ring-ink-900/10" role="group" aria-label="Revise mode">
          {[["List", false], ["Flashcards", true]].map(([label, value]) => (
            <button key={String(label)} type="button" aria-pressed={cards === value} onClick={() => setCards(value as boolean)} className={`rounded-full px-3 py-1 ${cards === value ? "bg-ink-900 text-white" : "text-ink-900/60"}`}>
              {label}
            </button>
          ))}
        </div>
      </div>
      <label className="flex items-center gap-2 rounded-xl bg-white px-3 ring-1 ring-ink-900/10 focus-within:ring-2 focus-within:ring-accent">
        <Icon name="search" className="h-4 w-4 text-ink-900/40" />
        <input
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIndex(0);
            setRevealed(false);
          }}
          placeholder="Search learned words"
          aria-label="Search learned words"
          className="min-w-0 flex-1 bg-transparent py-2.5 text-sm outline-none"
        />
      </label>

      {!card ? (
        <p className="rounded-2xl border border-dashed border-ink-900/15 px-4 py-5 text-center text-sm text-ink-900/40">{q ? "No learned word matches" : "Words you mark as learned show up here"}</p>
      ) : cards ? (
        <div className="flex flex-col gap-3">
          <button type="button" onClick={() => setRevealed((r) => !r)} aria-label={revealed ? "Hide meaning" : "Show meaning"} className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-3xl bg-white p-6 text-center ring-1 ring-ink-900/5">
            <span className="text-3xl font-bold break-words">{card.word}</span>
            <span className="text-sm font-semibold tracking-wide text-ink-900/50">{card.pronunciation}</span>
            {revealed ? (
              <>
                <span className="mt-2 text-lg">{card.meaning}</span>
                <span className="text-sm text-ink-900/60">“{card.examples[0]}”</span>
              </>
            ) : (
              <span className="mt-2 text-sm text-ink-900/40">Tap to see the meaning</span>
            )}
          </button>
          <div className="flex items-center justify-between">
            <button type="button" onClick={() => go(-1)} aria-label="Previous card" className="grid h-11 w-11 place-items-center rounded-full bg-white ring-1 ring-ink-900/10">
              <Icon name="arrow" className="h-5 w-5 rotate-180" />
            </button>
            <span className="text-sm font-medium text-ink-900/50">{learned.indexOf(card) + 1} / {learned.length}</span>
            <button type="button" onClick={() => go(1)} aria-label="Next card" className="grid h-11 w-11 place-items-center rounded-full bg-white ring-1 ring-ink-900/10">
              <Icon name="arrow" className="h-5 w-5" />
            </button>
          </div>
        </div>
      ) : (
        <ul className="divide-y divide-ink-900/5 rounded-3xl bg-white ring-1 ring-ink-900/5">
          {learned.map((w) => (
            <li key={w.id} className="p-4">
              <p className="font-semibold">
                {w.word} <span className="text-sm font-normal text-ink-900/50">· {w.pronunciation}</span>
              </p>
              <p className="mt-1 text-sm text-ink-900/70">{w.meaning}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// Admin: add, edit and delete words inside the existing Manage screen (writes go through its admin-checked `run`).
type WordFields = Omit<Word, "id">;
const BLANK: WordFields = { dayNumber: 1, word: "", partOfSpeech: "", pronunciation: "", meaning: "", examples: ["", "", ""] };
const input = "min-w-0 rounded-xl bg-paper-warm px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-accent";

function WordForm({ initial, submit, onSubmit, onCancel }: { initial: WordFields; submit: string; onSubmit: (w: WordFields) => void; onCancel?: () => void }) {
  const [w, setW] = useState(initial);
  const set = (patch: Partial<WordFields>) => setW((cur) => ({ ...cur, ...patch }));
  const field = (key: "word" | "partOfSpeech" | "pronunciation" | "meaning", label: string, max: number) => (
    <input value={w[key]} onChange={(e) => set({ [key]: e.target.value })} aria-label={label} placeholder={label} maxLength={max} required className={input} />
  );
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(w);
      }}
      className="flex flex-col gap-2 rounded-xl p-2 ring-1 ring-ink-900/10"
    >
      <div className="flex gap-2">
        <input type="number" min={1} max={366} required value={w.dayNumber || ""} onChange={(e) => set({ dayNumber: Number(e.target.value) })} aria-label="Day number" className={`w-16 shrink-0 ${input}`} />
        <span className="flex min-w-0 flex-1 flex-col">{field("word", "Word", 60)}</span>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {field("partOfSpeech", "Part of speech", 40)}
        {field("pronunciation", "Pronunciation (KLAIR-uh-fy)", 80)}
      </div>
      {field("meaning", "Meaning", 300)}
      {w.examples.map((ex, i) => (
        <input
          key={i}
          value={ex}
          onChange={(e) => set({ examples: w.examples.map((x, j) => (j === i ? e.target.value : x)) })}
          aria-label={`Example ${i + 1}`}
          placeholder={`Example ${i + 1}`}
          maxLength={300}
          required
          className={input}
        />
      ))}
      <div className="flex gap-2">
        <button type="submit" className="flex-1 rounded-xl bg-ink-900 py-2 text-sm font-semibold text-white">{submit}</button>
        {onCancel && (
          <button type="button" onClick={onCancel} className="rounded-xl px-4 py-2 text-sm font-semibold ring-1 ring-ink-900/10">
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}

export function WordAdmin({ module: m, run }: { module: Module; run: (method: "POST" | "PATCH" | "DELETE", body: object) => Promise<string | null | undefined> }) {
  const [editing, setEditing] = useState<string | null>(null);
  const [adding, setAdding] = useState(0); // bumped after each add to reset the form
  const words = m.words ?? [];
  const nextDay = Math.max(0, ...words.map((w) => w.dayNumber)) || 1;
  const btn = "grid h-9 w-9 shrink-0 place-items-center rounded-full text-ink-900/50";

  return (
    <div className="flex flex-col gap-1">
      {words.map((w) =>
        editing === w.id ? (
          <WordForm
            key={w.id}
            initial={w}
            submit="Save word"
            onCancel={() => setEditing(null)}
            onSubmit={(fields) => run("PATCH", { kind: "word", id: w.id, ...fields }).then((error) => !error && setEditing(null))}
          />
        ) : (
          <div key={w.id} className="flex items-center gap-2">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-paper-warm text-xs font-bold">{w.dayNumber}</span>
            <span className="min-w-0 flex-1 truncate text-sm">
              {w.word} <span className="text-ink-900/40">· {w.meaning}</span>
            </span>
            <button type="button" onClick={() => setEditing(w.id)} aria-label={`Edit ${w.word}`} className={btn}>
              <Icon name="pencil" className="h-4 w-4" />
            </button>
            <button type="button" onClick={() => confirm(`Delete "${w.word}"? Learners' progress on it is kept but hidden.`) && run("DELETE", { kind: "word", id: w.id })} aria-label={`Delete ${w.word}`} className={btn}>
              <Icon name="trash" className="h-4 w-4" />
            </button>
          </div>
        )
      )}
      <div className="mt-2">
        <WordForm key={adding} initial={{ ...BLANK, dayNumber: nextDay }} submit="Add word" onSubmit={(fields) => run("POST", { kind: "word", moduleId: m.id, ...fields }).then((error) => !error && setAdding((n) => n + 1))} />
      </div>
    </div>
  );
}
