"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Icon, { type IconName } from "@/components/Icon";
import { completeNote, learningApi, pullModules, saveNote, useModules, useNotes, useNotesSyncing, type Module, type Note, type NoteFields, type SubModule } from "@/lib/learning";
import { useSession } from "@/lib/session";
import { localDay, streak } from "@/lib/streak";
import { learnedCount, useVocab } from "@/lib/vocab";
import { VocabModule, WordAdmin } from "@/components/Vocab";

type View = { screen: "home" } | { screen: "module"; moduleId: string } | { screen: "note"; moduleId: string; subModuleId: string } | { screen: "admin" };
type Meta = { loading: boolean; error: string | null; admin: boolean; noteCounts: Record<string, number> };

const FIELDS: { key: keyof NoteFields; label: string; icon: IconName; placeholder: string }[] = [
  { key: "learned", label: "What I learned", icon: "bulb", placeholder: "Explain the topic in your own words" },
  { key: "example", label: "One real example", icon: "building", placeholder: "A real company, product or situation where this applies" },
  { key: "curiosity", label: "Curiosity", icon: "help", placeholder: "One question I still have or want to explore next" },
];

const moduleIcon = (m: Module): IconName => (m.kind === "vocab" ? "bookA" : /financ/i.test(m.name) ? "landmark" : "layers");
const noteFor = (notes: Note[], subModuleId: string) => notes.find((n) => n.subModuleId === subModuleId);
const doneCount = (m: Module, notes: Note[]) => m.subModules.filter((s) => noteFor(notes, s.id)?.isComplete).length;

export default function LearningTab({ voiceURI }: { voiceURI?: string }) {
  const session = useSession();
  const modules = useModules();
  const notes = useNotes();
  const vocab = useVocab();
  const [view, setView] = useState<View>({ screen: "home" });
  const [meta, setMeta] = useState<Meta>({ loading: true, error: null, admin: false, noteCounts: {} });

  const reload = async () => {
    if (!session) return;
    const { error, admin, noteCounts } = await pullModules(session);
    setMeta({ loading: false, error, admin, noteCounts });
    return error;
  };

  useEffect(() => {
    if (!session) return;
    let live = true;
    pullModules(session).then(({ error, admin, noteCounts }) => live && setMeta({ loading: false, error, admin, noteCounts }));
    return () => {
      live = false;
    };
  }, [session]);

  const home = () => setView({ screen: "home" });
  const mod = view.screen === "module" || view.screen === "note" ? modules.find((m) => m.id === view.moduleId) : undefined;
  const sub = view.screen === "note" ? mod?.subModules.find((s) => s.id === view.subModuleId) : undefined;

  if (view.screen === "admin" && meta.admin) return <AdminScreen modules={modules} noteCounts={meta.noteCounts} onBack={home} onChange={reload} />;
  if (mod?.kind === "vocab") return <VocabModule module={mod} voiceURI={voiceURI} onBack={home} />;
  if (mod && sub) return <NoteScreen key={sub.id} sub={sub} note={noteFor(notes, sub.id)} onBack={() => setView({ screen: "module", moduleId: mod.id })} />;
  if (mod) return <ModuleScreen module={mod} notes={notes} onBack={home} onOpen={(id) => setView({ screen: "note", moduleId: mod.id, subModuleId: id })} />;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-ink-900/50">{meta.loading && !modules.length ? "Loading modules…" : `${modules.length} module${modules.length === 1 ? "" : "s"}`}</p>
        {meta.admin && (
          <button type="button" onClick={() => setView({ screen: "admin" })} className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-sm font-semibold ring-1 ring-ink-900/10">
            <Icon name="shield" className="h-4 w-4" />
            Manage
          </button>
        )}
      </div>

      {meta.error && (
        <p role="alert" className="rounded-2xl bg-orange-100 px-4 py-3 text-sm text-orange-800">
          {meta.error}
          {modules.length > 0 && " Showing your saved copy."}
        </p>
      )}

      {meta.loading && !modules.length ? (
        [0, 1].map((i) => <div key={i} className="h-24 animate-pulse rounded-2xl bg-white ring-1 ring-ink-900/5" />)
      ) : !modules.length ? (
        <div className="flex min-h-[calc(100dvh-20rem)] flex-col items-center justify-center px-6 text-center">
          <span className="grid h-24 w-24 place-items-center rounded-full bg-white ring-1 ring-ink-900/5">
            <Icon name="book" className="h-12 w-12 text-accent" />
          </span>
          <p className="mt-6 text-2xl font-bold">Nothing to learn yet</p>
          <p className="mt-2 text-sm text-ink-900/50">{meta.admin ? "Tap Manage to add your first module." : "Modules show up here once they're added."}</p>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {modules.map((m) => {
            const isVocab = m.kind === "vocab";
            const done = isVocab ? learnedCount(m.words ?? [], vocab) : doneCount(m, notes);
            const total = isVocab ? (m.words ?? []).length : m.subModules.length;
            return (
              <li key={m.id}>
                <button type="button" onClick={() => setView({ screen: "module", moduleId: m.id })} className="flex w-full items-center gap-4 rounded-2xl bg-white p-4 text-left ring-1 ring-ink-900/5 active:scale-[0.99]">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-paper-warm text-accent">
                    <Icon name={moduleIcon(m)} className="h-6 w-6" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{m.name}</span>
                    <span className="mt-1 block text-xs font-medium text-ink-900/50">{isVocab ? `${done} / ${total} words` : `${done}/${total} days`}</span>
                    <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-ink-900/5" role="progressbar" aria-label={`${m.name} progress`} aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}>
                      <span className="block h-full rounded-full bg-accent" style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
                    </span>
                  </span>
                  <Icon name="arrow" className="h-5 w-5 shrink-0 text-ink-900/30" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export function BackButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="inline-flex items-center gap-1.5 self-start text-sm font-semibold text-ink-900/60">
      <Icon name="arrow" className="h-4 w-4 rotate-180" />
      {label}
    </button>
  );
}

function ModuleScreen({ module: m, notes, onBack, onOpen }: { module: Module; notes: Note[]; onBack: () => void; onOpen: (subModuleId: string) => void }) {
  const today = m.subModules.find((s) => !noteFor(notes, s.id)?.isComplete);
  return (
    <div className="flex flex-col gap-4">
      <BackButton label="All modules" onClick={onBack} />
      <div className="rounded-3xl bg-ink-900 p-5 text-white">
        <Icon name={moduleIcon(m)} className="h-6 w-6 text-accent" />
        <p className="mt-3 text-xl font-bold break-words">{m.name}</p>
        <p className="mt-1 text-sm text-white/60">{doneCount(m, notes)}/{m.subModules.length} days</p>
      </div>
      {!m.subModules.length ? (
        <p className="rounded-2xl border border-dashed border-ink-900/15 px-4 py-5 text-center text-sm text-ink-900/40">No days in this module yet</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {m.subModules.map((s) => {
            const note = noteFor(notes, s.id);
            const status = note?.isComplete ? "Completed" : note && (note.learned || note.example || note.curiosity) ? "Draft" : "Not started";
            const isToday = s.id === today?.id;
            return (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => onOpen(s.id)}
                  className={`flex w-full items-center gap-3 rounded-2xl bg-white p-3 text-left active:scale-[0.99] ${isToday ? "ring-2 ring-accent" : "ring-1 ring-ink-900/5"}`}
                >
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-paper-warm text-sm font-bold">{s.dayNumber}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{s.title}</span>
                    {isToday && (
                      <span className="mt-0.5 inline-flex items-center gap-1 text-xs font-semibold text-accent">
                        <Icon name="calendar" className="h-3.5 w-3.5" />
                        Today
                      </span>
                    )}
                  </span>
                  <Icon
                    name={status === "Completed" ? "checkCircle" : status === "Draft" ? "pencil" : "circle"}
                    className={`h-6 w-6 shrink-0 ${status === "Completed" ? "text-emerald-600" : status === "Draft" ? "text-accent" : "text-ink-900/25"}`}
                  />
                  <span className="sr-only">{status}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function NoteScreen({ sub, note, onBack }: { sub: SubModule; note?: Note; onBack: () => void }) {
  const [editing, setEditing] = useState(!note?.isComplete);
  const syncing = useNotesSyncing();
  const learned = note?.learned.trim() ?? "";

  return (
    <div className="flex flex-col gap-4">
      <BackButton label="All days" onClick={onBack} />
      <div className="rounded-3xl bg-ink-900 p-5 text-white">
        <div className="flex items-start justify-between">
          <p className="text-sm font-semibold text-accent">Day {sub.dayNumber}</p>
          {!editing && (
            <button type="button" onClick={() => setEditing(true)} aria-label="Edit note" className="-m-2 grid h-9 w-9 place-items-center rounded-full text-white/60 active:bg-white/10">
              <Icon name="pencil" className="h-5 w-5" />
            </button>
          )}
        </div>
        <h2 className="mt-2 text-xl font-bold break-words">{sub.title}</h2>
        {note && <p className="mt-2 text-xs text-white/50" aria-live="polite">{note.isComplete ? "Completed · " : "Draft · "}{syncing ? "Syncing…" : "Saved"}</p>}
      </div>

      {editing ? (
        <form
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            if (!learned) return;
            completeNote(sub.id);
            setEditing(false);
          }}
          className="flex flex-col gap-3"
        >
          {FIELDS.map((f) => (
            <div key={f.key} className="rounded-3xl bg-white p-3 ring-1 ring-ink-900/5">
              <label htmlFor={`note-${f.key}`} className="mb-2 flex items-center gap-2 px-1 font-semibold">
                <Icon name={f.icon} className="h-5 w-5 text-accent" />
                {f.label}
                {f.key === "learned" && <span className="text-xs font-medium text-ink-900/40">Required</span>}
              </label>
              <textarea
                id={`note-${f.key}`}
                value={note?.[f.key] ?? ""}
                onChange={(e) => saveNote(sub.id, { [f.key]: e.target.value })}
                rows={f.key === "learned" ? 5 : 3}
                maxLength={4000}
                placeholder={f.placeholder}
                className="w-full resize-none rounded-xl bg-paper-warm px-4 py-3 outline-none focus:ring-2 focus:ring-accent"
              />
            </div>
          ))}
          <button type="submit" disabled={!learned} className="w-full rounded-xl bg-ink-900 py-3 font-semibold text-white disabled:opacity-40">
            {note?.isComplete ? "Done" : "Save & complete"}
          </button>
          {!learned && <p className="text-center text-xs text-ink-900/50">Write what you learned to complete the day.</p>}
        </form>
      ) : (
        <div className="divide-y divide-ink-900/5 rounded-3xl bg-white ring-1 ring-ink-900/5">
          {FIELDS.map((f) => (
            <section key={f.key} className="p-4">
              <h3 className="flex items-center gap-2 font-semibold">
                <Icon name={f.icon} className="h-5 w-5 text-accent" />
                {f.label}
              </h3>
              <p className={`mt-2 whitespace-pre-wrap ${note?.[f.key] ? "" : "text-ink-900/40"}`}>{note?.[f.key] || "Nothing written"}</p>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

// Header streak: 🔥 + current streak, lit once today's note or vocabulary day is done. Tapping opens the details sheet.
// Both feed dates into one set, so doing both on the same day still counts once.
export function StreakButton() {
  const notes = useNotes();
  const vocab = useVocab();
  const sheet = useRef<HTMLDialogElement>(null);
  const s = streak([...notes, ...vocab].flatMap((n) => (n.completedOn ? [n.completedOn] : [])), localDay());

  return (
    <>
      <button
        type="button"
        onClick={() => sheet.current?.showModal()}
        aria-label={`${s.current} day streak, today ${s.doneToday ? "done" : "pending"}`}
        className="inline-flex h-10 items-center gap-1 rounded-full bg-paper-warm px-2.5 text-sm font-bold ring-1 ring-ink-900/10 active:scale-95"
      >
        <Icon name="flame" className={`h-5 w-5 ${s.doneToday ? "animate-pulse text-accent drop-shadow-[0_0_6px_rgb(255_107_26/0.7)]" : "text-ink-900/30"}`} />
        {s.current}
      </button>
      <dialog
        ref={sheet}
        aria-label="Learning streak"
        onClick={(e) => e.target === e.currentTarget && sheet.current?.close()}
        className="mx-auto mt-auto mb-0 w-full max-w-lg rounded-t-3xl bg-white text-ink-900 backdrop:bg-ink-900/40"
      >
        <div className="p-6 pb-[max(env(safe-area-inset-bottom),1.5rem)]">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold">Learning streak</h2>
            <button type="button" onClick={() => sheet.current?.close()} aria-label="Close" className="-m-2 grid h-10 w-10 place-items-center rounded-full text-ink-900/50">
              <Icon name="close" className="h-5 w-5" />
            </button>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3">
            {[["Current", s.current], ["Longest", s.longest]].map(([label, n]) => (
              <div key={label} className="rounded-2xl bg-paper-warm p-4 text-center">
                <p className="text-2xl font-bold">{n}</p>
                <p className="text-xs font-medium text-ink-900/50">{label} streak</p>
              </div>
            ))}
          </div>
          <p className="mt-5 text-sm font-medium text-ink-900/50">Last 7 days</p>
          <ol className="mt-2 flex justify-between">
            {s.week.map(({ day, done }) => {
              const date = new Date(`${day}T00:00`);
              return (
                <li key={day} className="flex flex-col items-center gap-1.5 text-xs font-medium text-ink-900/50">
                  <span
                    className={`h-7 w-7 rounded-full ${done ? "bg-accent" : "bg-ink-900/10"}`}
                    aria-label={`${date.toLocaleDateString(undefined, { weekday: "long" })}: ${done ? "done" : "missed"}`}
                    role="img"
                  />
                  {date.toLocaleDateString(undefined, { weekday: "narrow" })}
                </li>
              );
            })}
          </ol>
          <p className="mt-5 text-sm text-ink-900/60">{s.doneToday ? "Today's learning is done. See you tomorrow!" : "Complete one day's note or vocabulary today to keep your streak."}</p>
        </div>
      </dialog>
    </>
  );
}

// Title (+ day number for sub-modules) form, used to add and to edit.
function ItemForm({ label, initial, day, submit, onSubmit, onCancel }: { label: string; initial: string; day?: number; submit: string; onSubmit: (title: string, day: number) => void; onCancel?: () => void }) {
  const [title, setTitle] = useState(initial);
  const [dayNumber, setDayNumber] = useState(day ?? 0);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!title.trim()) return;
        onSubmit(title, dayNumber);
        if (!onCancel) setTitle("");
      }}
      className="flex gap-2"
    >
      {day !== undefined && (
        <input
          type="number"
          min={1}
          max={366}
          required
          value={dayNumber || ""}
          onChange={(e) => setDayNumber(Number(e.target.value))}
          aria-label="Day number"
          className="w-16 shrink-0 rounded-xl bg-paper-warm px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-accent"
        />
      )}
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => e.key === "Escape" && onCancel?.()}
        aria-label={label}
        placeholder={label}
        maxLength={120}
        autoFocus={!!onCancel}
        className="min-w-0 flex-1 rounded-xl bg-paper-warm px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-accent"
      />
      <button type="submit" disabled={!title.trim()} aria-label={submit} className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-ink-900 text-white disabled:opacity-40">
        <Icon name={onCancel ? "check" : "plus"} className="h-5 w-5" />
      </button>
      {onCancel && (
        <button type="button" onClick={onCancel} aria-label="Cancel" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl ring-1 ring-ink-900/10">
          <Icon name="close" className="h-5 w-5" />
        </button>
      )}
    </form>
  );
}

function RowActions({ name, index, count, onMove, onEdit, onDelete }: { name: string; index: number; count: number; onMove: (dir: -1 | 1) => void; onEdit: () => void; onDelete: () => void }) {
  const btn = "grid h-9 w-9 place-items-center rounded-full text-ink-900/50 disabled:opacity-25";
  return (
    <span className="flex shrink-0">
      <button type="button" onClick={() => onMove(-1)} disabled={index === 0} aria-label={`Move ${name} up`} className={btn}>
        <Icon name="arrow" className="h-4 w-4 -rotate-90" />
      </button>
      <button type="button" onClick={() => onMove(1)} disabled={index === count - 1} aria-label={`Move ${name} down`} className={btn}>
        <Icon name="arrow" className="h-4 w-4 rotate-90" />
      </button>
      <button type="button" onClick={onEdit} aria-label={`Rename ${name}`} className={btn}>
        <Icon name="pencil" className="h-4 w-4" />
      </button>
      <button type="button" onClick={onDelete} aria-label={`Delete ${name}`} className={btn}>
        <Icon name="trash" className="h-4 w-4" />
      </button>
    </span>
  );
}

const swap = (ids: string[], i: number, dir: -1 | 1) => {
  const next = [...ids];
  [next[i], next[i + dir]] = [next[i + dir], next[i]];
  return next;
};

const notesWarning = (count: number) =>
  count ? ` ${count} note${count === 1 ? " was" : "s were"} written for it. They'll be archived and hidden from learners.` : "";

function AdminScreen({ modules, noteCounts, onBack, onChange }: { modules: Module[]; noteCounts: Record<string, number>; onBack: () => void; onChange: () => Promise<string | null | undefined> }) {
  const session = useSession();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null); // id of the module or sub-module being renamed

  const run = async (method: "POST" | "PATCH" | "PUT" | "DELETE", body: object) => {
    if (!session) return;
    setBusy(true);
    const { error } = await learningApi(session, method, body);
    setError(error ?? (await onChange()) ?? null);
    setEditing(null);
    setBusy(false);
    return error;
  };

  return (
    <div className="flex flex-col gap-4">
      <BackButton label="Learning" onClick={onBack} />
      <div className="flex items-center gap-2">
        <Icon name="shield" className="h-5 w-5 text-accent" />
        <h2 className="font-bold">Manage modules</h2>
        {busy && <span className="text-sm text-ink-900/50" aria-live="polite">Saving…</span>}
      </div>
      {error && <p role="alert" className="rounded-2xl bg-orange-100 px-4 py-3 text-sm text-orange-800">{error}</p>}

      <fieldset disabled={busy} className="flex min-w-0 flex-col gap-3">
        <div className="rounded-2xl bg-white p-3 ring-1 ring-ink-900/5">
          <ItemForm label="New module name" initial="" submit="Add module" onSubmit={(name) => run("POST", { kind: "module", name })} />
        </div>

        {!modules.length && <p className="rounded-2xl border border-dashed border-ink-900/15 px-4 py-5 text-center text-sm text-ink-900/40">No modules yet</p>}

        {modules.map((m, i) => {
          const notes = m.subModules.reduce((sum, s) => sum + (noteCounts[s.id] ?? 0), 0);
          const nextDay = Math.max(0, ...m.subModules.map((s) => s.dayNumber)) + 1;
          // Rename outside <summary>, where typing a space would toggle the card.
          if (editing === m.id) {
            return (
              <div key={m.id} className="rounded-2xl bg-white p-3 ring-1 ring-ink-900/5">
                <ItemForm label="Module name" initial={m.name} submit="Save name" onCancel={() => setEditing(null)} onSubmit={(name) => run("PATCH", { kind: "module", id: m.id, name })} />
              </div>
            );
          }
          return (
            // Empty modules start open so the add-day form is visible; set via ref so adding day 1 doesn't collapse it.
            <details key={m.id} ref={(el) => void (el && !m.subModules.length && (el.open = true))} className="group rounded-2xl bg-white ring-1 ring-ink-900/5">
              <summary className="flex cursor-pointer list-none items-center gap-2 p-3 [&::-webkit-details-marker]:hidden">
                <Icon name="arrow" className="h-4 w-4 shrink-0 text-ink-900/30 transition group-open:rotate-90" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{m.name}</span>
                  <span className="text-xs font-medium text-ink-900/50">{m.kind === "vocab" ? `${m.words?.length ?? 0} words` : `${m.subModules.length} days`}</span>
                </span>
                <span onClick={(e) => e.preventDefault()}>
                  <RowActions
                    name={m.name}
                    index={i}
                    count={modules.length}
                    onMove={(dir) => run("PUT", { kind: "module", ids: swap(modules.map((x) => x.id), i, dir) })}
                    onEdit={() => setEditing(m.id)}
                    onDelete={() => confirm(`Delete "${m.name}" and its ${m.subModules.length} days?${notesWarning(notes)}`) && run("DELETE", { kind: "module", id: m.id })}
                  />
                </span>
              </summary>
              {m.kind === "vocab" ? (
                <div className="border-t border-ink-900/5 p-3">
                  <WordAdmin module={m} run={run} />
                </div>
              ) : (
              <div className="flex flex-col gap-1 border-t border-ink-900/5 p-3">
                {m.subModules.map((s, j) =>
                  editing === s.id ? (
                    <ItemForm key={s.id} label="Topic title" initial={s.title} day={s.dayNumber} submit="Save day" onCancel={() => setEditing(null)} onSubmit={(title, dayNumber) => run("PATCH", { kind: "subModule", id: s.id, title, dayNumber })} />
                  ) : (
                    <div key={s.id} className="flex items-center gap-2">
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-paper-warm text-xs font-bold">{s.dayNumber}</span>
                      <span className="min-w-0 flex-1 truncate text-sm">{s.title}</span>
                      <RowActions
                        name={`day ${s.dayNumber}`}
                        index={j}
                        count={m.subModules.length}
                        onMove={(dir) => run("PUT", { kind: "subModule", ids: swap(m.subModules.map((x) => x.id), j, dir) })}
                        onEdit={() => setEditing(s.id)}
                        onDelete={() => confirm(`Delete day ${s.dayNumber}: "${s.title}"?${notesWarning(noteCounts[s.id] ?? 0)}`) && run("DELETE", { kind: "subModule", id: s.id })}
                      />
                    </div>
                  )
                )}
                <div className="mt-2">
                  <ItemForm key={nextDay} label="New topic title" initial="" day={nextDay} submit="Add day" onSubmit={(title, dayNumber) => run("POST", { kind: "subModule", moduleId: m.id, title, dayNumber })} />
                </div>
              </div>
              )}
            </details>
          );
        })}
      </fieldset>
    </div>
  );
}
