"use client";

import { useState, type FormEvent } from "react";
import Icon from "@/components/Icon";
import { addAnswer, editQuestion, removeAnswer, removeQuestion, useQuestions, type Question } from "@/lib/clarity";

const when = (at: number) => new Date(at).toLocaleString(undefined, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

export default function ClarityTab({ openId, onOpen }: { openId: string | null; onOpen: (id: string | null) => void }) {
  const questions = useQuestions();
  const open = questions.find((q) => q.id === openId);
  if (open) return <Thread question={open} onBack={() => onOpen(null)} />;

  if (!questions.length) {
    return (
      <div className="flex min-h-[calc(100dvh-16rem)] flex-col items-center justify-center px-6 text-center">
        <span className="grid h-24 w-24 place-items-center rounded-full bg-white ring-1 ring-ink-900/5">
          <Icon name="brain" className="h-12 w-12 text-accent" />
        </span>
        <p className="mt-6 text-2xl font-bold">What are you unsure about?</p>
        <p className="mt-2 text-sm text-ink-900/50">Tap the brain button at the bottom left and ask yourself a question out loud. Then write answers to it over time.</p>
      </div>
    );
  }

  return (
    <>
      <p className="mb-3 text-sm font-medium text-ink-900/50">{questions.length} question{questions.length > 1 ? "s" : ""}</p>
      <ul className="flex flex-col gap-3">
        {questions.map((q) => (
          <li key={q.id}>
            <button type="button" onClick={() => onOpen(q.id)} className="flex w-full items-center gap-3 rounded-2xl bg-white p-4 text-left ring-1 ring-ink-900/5 active:scale-[0.99]">
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{q.text}</span>
                <span className="mt-1 block text-xs font-medium text-ink-900/50">
                  {q.answers.length ? `${q.answers.length} answer${q.answers.length > 1 ? "s" : ""}` : "No answers yet"} · {when(q.at)}
                </span>
              </span>
              <Icon name="arrow" className="h-5 w-5 shrink-0 text-ink-900/30" />
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

function Thread({ question, onBack }: { question: Question; onBack: () => void }) {
  const [draft, setDraft] = useState("");
  const [editing, setEditing] = useState<string | null>(null); // the question text being edited, null when not editing

  const saveEdit = (e: FormEvent) => {
    e.preventDefault();
    if (!editing?.trim()) return;
    editQuestion(question.id, editing);
    setEditing(null);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    addAnswer(question.id, draft);
    setDraft("");
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <button type="button" onClick={onBack} className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-900/60">
          <Icon name="arrow" className="h-4 w-4 rotate-180" />
          All questions
        </button>
        <button
          type="button"
          onClick={() => {
            if (!confirm("Delete this question and all its answers?")) return;
            removeQuestion(question.id);
            onBack();
          }}
          aria-label="Delete question"
          className="grid h-9 w-9 place-items-center rounded-full text-ink-900/50 active:bg-white"
        >
          <Icon name="trash" className="h-5 w-5" />
        </button>
      </div>

      <div className="rounded-3xl bg-ink-900 p-5 text-white">
        <div className="flex items-start justify-between">
          <Icon name="brain" className="h-6 w-6 text-accent" />
          {editing === null && (
            <button type="button" onClick={() => setEditing(question.text)} aria-label="Edit question" className="-m-2 grid h-9 w-9 place-items-center rounded-full text-white/60 active:bg-white/10">
              <Icon name="pencil" className="h-5 w-5" />
            </button>
          )}
        </div>
        {editing === null ? (
          <p className="mt-3 text-xl font-bold">{question.text}</p>
        ) : (
          <form onSubmit={saveEdit} className="mt-3">
            <label htmlFor="question-text" className="sr-only">Question</label>
            <textarea
              id="question-text"
              autoFocus
              value={editing}
              onChange={(e) => setEditing(e.target.value)}
              onKeyDown={(e) => e.key === "Escape" && setEditing(null)}
              rows={3}
              maxLength={500}
              className="w-full resize-none rounded-xl bg-white/10 px-4 py-3 text-lg font-bold outline-none focus:ring-2 focus:ring-accent"
            />
            <div className="mt-2 flex gap-2">
              <button type="submit" disabled={!editing.trim()} className="flex-1 rounded-xl bg-accent py-2 font-semibold text-white disabled:opacity-40">
                Save
              </button>
              <button type="button" onClick={() => setEditing(null)} className="flex-1 rounded-xl bg-white/10 py-2 font-semibold">
                Cancel
              </button>
            </div>
          </form>
        )}
        <p className="mt-2 text-xs text-white/50">Asked {when(question.at)}</p>
      </div>

      <form onSubmit={submit} className="rounded-3xl bg-white p-3 ring-1 ring-ink-900/5">
        <label htmlFor="answer" className="sr-only">Your answer</label>
        <textarea
          id="answer"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          rows={3}
          maxLength={2000}
          placeholder="Write an answer…"
          className="w-full resize-none rounded-xl bg-paper-warm px-4 py-3 outline-none focus:ring-2 focus:ring-accent"
        />
        <button type="submit" disabled={!draft.trim()} className="mt-2 w-full rounded-xl bg-ink-900 py-2.5 font-semibold text-white disabled:opacity-40">
          Add answer
        </button>
      </form>

      {question.answers.length > 0 && (
        <>
          <p className="text-sm font-medium text-ink-900/50">Answers · {question.answers.length}</p>
          <ul className="flex flex-col gap-3">
            {question.answers.map((a) => (
              <li key={a.id} className="rounded-2xl bg-white p-4 ring-1 ring-ink-900/5">
                <p className="whitespace-pre-wrap">{a.text}</p>
                <div className="mt-2 flex items-center justify-between text-xs text-ink-900/40">
                  <span>{when(a.at)}</span>
                  <button type="button" onClick={() => removeAnswer(question.id, a.id)} aria-label="Delete answer" className="-m-2 p-2">
                    <Icon name="trash" className="h-4 w-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
