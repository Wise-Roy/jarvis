"use client";

import { useState } from "react";
import type { Priority } from "@/lib/cleanup";
import { removeTodo, updateTodo, type Todo } from "@/lib/todos";
import Icon from "./Icon";

const NEXT: Record<Priority, Priority> = { low: "med", med: "high", high: "low" };
const PRIORITY_STYLE: Record<Priority, string> = {
  high: "bg-ink-900 text-white",
  med: "bg-paper-warm text-ink-900 ring-1 ring-ink-900/10",
  low: "bg-orange-100 text-orange-700",
};

export default function TodoItem({ todo: t, speaking, onSpeak }: { todo: Todo; speaking: boolean; onSpeak: () => void }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");

  const save = () => {
    if (draft.trim()) updateTodo(t.id, { text: draft.trim() });
    setEditing(false);
  };

  return (
    <li className="group flex items-start gap-3 rounded-2xl border border-ink-900/10 bg-white p-4 transition hover:shadow-lg hover:shadow-ink-900/5">
      <button
        type="button"
        role="checkbox"
        aria-checked={t.done}
        aria-label={`Mark "${t.text}" ${t.done ? "not done" : "done"}`}
        onClick={() => updateTodo(t.id, { done: !t.done })}
        className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-lg border-2 text-white transition ${
          t.done ? "border-transparent bg-linear-to-br from-accent-from to-accent-to" : "border-ink-900/20 hover:border-accent"
        }`}
      >
        {t.done && <Icon name="check" className="h-4 w-4" />}
      </button>

      <div className="min-w-0 flex-1">
        {editing ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              save();
            }}
            className="flex flex-wrap gap-2"
          >
            <input
              autoFocus
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => e.key === "Escape" && setEditing(false)}
              aria-label="Edit task"
              className="min-w-0 flex-1 rounded-lg border-2 border-accent px-3 py-1.5 outline-none"
            />
            <button type="submit" className="rounded-lg bg-ink-900 px-3 py-1.5 text-sm font-semibold text-white">Save</button>
            <button type="button" onClick={() => setEditing(false)} className="rounded-lg px-3 py-1.5 text-sm font-medium text-ink-900/60 hover:bg-paper-warm">Cancel</button>
          </form>
        ) : (
          <p className={`font-medium break-words ${t.done ? "text-ink-900/40 line-through" : ""}`}>{t.text}</p>
        )}

        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => updateTodo(t.id, { priority: NEXT[t.priority] })}
            title="Click to change priority"
            aria-label={`Priority ${t.priority}, click to change`}
            className={`rounded-full px-2.5 py-0.5 font-bold uppercase ${PRIORITY_STYLE[t.priority]}`}
          >
            {t.priority}
          </button>
          {t.due && <span className="rounded-full bg-paper-cream px-2.5 py-0.5 font-semibold text-ink-900/70">Due {t.due}</span>}
          {t.raw !== t.text && (
            <span className="flex items-center gap-1 font-semibold text-accent" title={`Heard: “${t.raw}”`}>
              <Icon name="sparkles" className="h-3.5 w-3.5" /> AI-cleaned
            </span>
          )}
        </div>
      </div>

      {!editing && (
        <div className="flex shrink-0 gap-1 transition sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100">
          <button type="button" onClick={onSpeak} aria-pressed={speaking} aria-label={`Speak "${t.text}"`} className={`grid h-8 w-8 place-items-center rounded-lg text-accent hover:bg-orange-50 ${speaking ? "bg-orange-50" : ""}`}>
            <Icon name="speaker" className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setDraft(t.text);
              setEditing(true);
            }}
            aria-label={`Edit "${t.text}"`}
            className="grid h-8 w-8 place-items-center rounded-lg text-ink-900 hover:bg-paper-warm"
          >
            <Icon name="pencil" className="h-4 w-4" />
          </button>
          <button type="button" onClick={() => removeTodo(t.id)} aria-label={`Delete "${t.text}"`} className="grid h-8 w-8 place-items-center rounded-lg text-accent hover:bg-orange-50">
            <Icon name="trash" className="h-4 w-4" />
          </button>
        </div>
      )}
    </li>
  );
}
