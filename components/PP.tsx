"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Icon, { type IconName } from "@/components/Icon";
import {
  activeCategories, activeDays, addMonths, avgScore, between, completedCount, dayScore, fmtHours, goalProgress, hours, inMonth, monthDays, monthOf, monthTarget, ofCategory, outcomeTotals, pct, range,
  removeActivity, removeGoal, saveActivity, saveCategory, saveGoal, saveReview, saveSettings, STATUS_LABEL, targetFor, today, usePP, usePPSyncing, weekStart, weekTarget,
  type Activity, type ActivityInput, type Category, type Goal, type Metric, type PP, type Settings, type Status,
} from "@/lib/pp";
import { addDays } from "@/lib/streak";

// PP (Productivity Progress): five sections over one synced store. Every number on screen is computed from the saved activities.
const SECTIONS = [
  { key: "overview", label: "Overview" },
  { key: "log", label: "Daily Log" },
  { key: "categories", label: "Categories" },
  { key: "analytics", label: "Analytics" },
  { key: "goals", label: "Goals" },
] as const;
type Section = (typeof SECTIONS)[number]["key"];

const input = "w-full rounded-xl bg-paper-warm px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-accent";
const card = "rounded-2xl bg-white p-4 ring-1 ring-ink-900/5";
const dayLabel = (day: string, opts: Intl.DateTimeFormatOptions = { weekday: "short", day: "numeric", month: "short" }) => new Date(`${day}T00:00`).toLocaleDateString(undefined, opts);
const monthLabel = (month: string) => new Date(`${month}-01T00:00`).toLocaleDateString(undefined, { month: "long", year: "numeric" });
const catName = (pp: PP, id: string) => pp.categories.find((c) => c.id === id)?.name ?? "Unknown";
const delta = (now: number, before: number) => (before > 0 ? `${now >= before ? "+" : ""}${Math.round(((now - before) / before) * 100)}% vs previous` : now > 0 ? "New activity vs previous" : "No change");

export default function PPTab() {
  const pp = usePP();
  const [section, setSection] = useState<Section>("overview");
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [editing, setEditing] = useState<Activity | "new" | null>(null);

  const go = (s: Section) => {
    setSection(s);
    setCategoryId(null);
  };

  return (
    <div className="flex flex-col gap-4">
      <nav aria-label="Productivity sections" className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1">
        {SECTIONS.map((s) => (
          <button
            key={s.key}
            type="button"
            onClick={() => go(s.key)}
            aria-current={section === s.key ? "page" : undefined}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-semibold ring-1 transition ${section === s.key ? "bg-ink-900 text-white ring-ink-900" : "bg-white text-ink-900/70 ring-ink-900/10"}`}
          >
            {s.label}
          </button>
        ))}
      </nav>

      {section === "overview" ? (
        <Overview pp={pp} onAdd={() => setEditing("new")} onCategory={(id) => (setSection("categories"), setCategoryId(id))} />
      ) : section === "log" ? (
        <DailyLog pp={pp} onAdd={() => setEditing("new")} onEdit={setEditing} />
      ) : section === "categories" ? (
        <Categories pp={pp} openId={categoryId} onOpen={setCategoryId} onEdit={setEditing} />
      ) : section === "analytics" ? (
        <Analytics pp={pp} />
      ) : (
        <Goals pp={pp} />
      )}

      <Sheet open={!!editing} title={editing === "new" ? "Log activity" : "Edit activity"} onClose={() => setEditing(null)}>
        {editing && <ActivityForm key={editing === "new" ? "new" : editing.id} pp={pp} activity={editing === "new" ? undefined : editing} onDone={() => setEditing(null)} />}
      </Sheet>
    </div>
  );
}

// ---------------- Shared pieces ----------------

function Sheet({ open, title, onClose, children }: { open: boolean; title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (open && !ref.current?.open) ref.current?.showModal();
    if (!open) ref.current?.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="mx-auto mt-auto mb-0 max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white text-ink-900 backdrop:bg-ink-900/40"
    >
      <div className="p-5 pb-[max(env(safe-area-inset-bottom),1.5rem)]">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="-m-2 grid h-10 w-10 place-items-center rounded-full text-ink-900/50">
            <Icon name="close" className="h-5 w-5" />
          </button>
        </div>
        {open && children}
      </div>
    </dialog>
  );
}

function Stat({ label, value, hint, tip }: { label: string; value: ReactNode; hint?: string; tip?: string }) {
  return (
    <div className="rounded-2xl bg-white p-3.5 ring-1 ring-ink-900/5" title={tip}>
      <p className="text-xs font-medium text-ink-900/50">{label}</p>
      <p className="mt-1 text-xl font-bold">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-ink-900/45">{hint}</p>}
    </div>
  );
}

function Progress({ value, label }: { value: number | null; label: string }) {
  const v = Math.max(0, Math.min(100, value ?? 0));
  return (
    <span className="block h-1.5 overflow-hidden rounded-full bg-ink-900/5" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(v)}>
      <span className={`block h-full rounded-full ${(value ?? 0) >= 100 ? "bg-emerald-600" : "bg-accent"}`} style={{ width: `${v}%` }} />
    </span>
  );
}

function Panel({ title, tip, children, action }: { title: string; tip?: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className={card}>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-1.5 font-semibold">
          {title}
          {tip && (
            <span title={tip} aria-label={tip} className="text-ink-900/35">
              <Icon name="help" className="h-4 w-4" />
            </span>
          )}
        </h3>
        {action}
      </div>
      {children}
    </section>
  );
}

function Empty({ icon, title, text, action }: { icon: IconName; title: string; text: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-ink-900/15 px-6 py-8 text-center">
      <Icon name={icon} className="h-8 w-8 text-accent" />
      <p className="mt-3 font-semibold">{title}</p>
      <p className="mt-1 text-sm text-ink-900/50">{text}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

const PrimaryButton = ({ onClick, children, icon = "plus" }: { onClick: () => void; children: ReactNode; icon?: IconName }) => (
  <button type="button" onClick={onClick} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-ink-900 px-4 py-2.5 text-sm font-semibold text-white active:scale-[0.98]">
    <Icon name={icon} className="h-4 w-4" />
    {children}
  </button>
);

// Vertical bars, one hue. Bars with no logged days are drawn as a dashed outline so "not logged" never looks like "zero".
type BarDatum = { key: string; label: string; value: number; title: string; missing?: boolean };
function Bars({ data, format = fmtHours, labelEvery = 1, caption }: { data: BarDatum[]; format?: (v: number) => string; labelEvery?: number; caption: string }) {
  const max = Math.max(...data.map((d) => d.value), 0.0001);
  const showValues = data.length <= 8;
  return (
    <figure>
      <div className="flex h-36 items-end gap-1" role="img" aria-label={caption}>
        {data.map((d) => (
          <div key={d.key} className="group flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1" title={d.title}>
            {showValues && <span className="text-[10px] font-semibold text-ink-900/60">{d.missing ? "–" : format(d.value)}</span>}
            <span
              className={`w-full max-w-8 rounded-t ${d.missing ? "border border-dashed border-ink-900/20" : "bg-accent group-hover:bg-accent-to"}`}
              style={{ height: d.missing ? 4 : `${Math.max(d.value > 0 ? 4 : 2, (d.value / max) * 100)}%`, opacity: d.missing ? 1 : d.value > 0 ? 1 : 0.3 }}
            />
          </div>
        ))}
      </div>
      <div className="mt-1 flex gap-1 border-t border-ink-900/10 pt-1">
        {data.map((d, i) => (
          <span key={d.key} className="min-w-0 flex-1 truncate text-center text-[10px] text-ink-900/45">{i % labelEvery === 0 ? d.label : ""}</span>
        ))}
      </div>
      <figcaption className="sr-only">{caption}</figcaption>
    </figure>
  );
}

// Horizontal actual-vs-target rows: the bar is the actual, the tick the target.
function TargetRows({ rows }: { rows: { key: string; label: string; actual: number; target: number; sub?: string }[] }) {
  const max = Math.max(...rows.map((r) => Math.max(r.actual, r.target)), 0.0001);
  return (
    <ul className="flex flex-col gap-3">
      {rows.map((r) => (
        <li key={r.key} title={`${r.label}: ${fmtHours(r.actual)} of ${fmtHours(r.target)} target`}>
          <div className="flex items-baseline justify-between gap-2 text-sm">
            <span className="truncate font-medium">{r.label}</span>
            <span className="shrink-0 text-xs text-ink-900/60">
              {fmtHours(r.actual)} / {fmtHours(r.target)}
              {r.sub && ` · ${r.sub}`}
            </span>
          </div>
          <div className="relative mt-1 h-2.5 rounded-full bg-ink-900/5">
            <span className={`absolute inset-y-0 left-0 rounded-full ${r.target > 0 && r.actual >= r.target ? "bg-emerald-600" : "bg-accent"}`} style={{ width: `${(r.actual / max) * 100}%` }} />
            {r.target > 0 && <span className="absolute -inset-y-1 w-0.5 rounded bg-ink-900" style={{ left: `calc(${(r.target / max) * 100}% - 1px)` }} aria-hidden="true" />}
          </div>
        </li>
      ))}
    </ul>
  );
}

function Stepper({ label, onPrev, onNext, nextDisabled }: { label: string; onPrev: () => void; onNext: () => void; nextDisabled?: boolean }) {
  return (
    <div className="flex items-center justify-between rounded-2xl bg-white p-1.5 ring-1 ring-ink-900/5">
      <button type="button" onClick={onPrev} aria-label="Previous" className="grid h-9 w-9 place-items-center rounded-xl active:bg-paper-warm">
        <Icon name="arrow" className="h-4 w-4 rotate-180" />
      </button>
      <span className="text-sm font-semibold">{label}</span>
      <button type="button" onClick={onNext} disabled={nextDisabled} aria-label="Next" className="grid h-9 w-9 place-items-center rounded-xl active:bg-paper-warm disabled:opacity-30">
        <Icon name="arrow" className="h-4 w-4" />
      </button>
    </div>
  );
}

// ---------------- Overview ----------------

function Overview({ pp, onAdd, onCategory }: { pp: PP; onAdd: () => void; onCategory: (id: string) => void }) {
  const day = today();
  const week = weekStart(day);
  const month = monthOf(day);
  const acts = pp.activities;
  const weekActs = between(acts, week, addDays(week, 6));
  const monthActs = inMonth(acts, month);
  const wTarget = weekTarget(pp, week);
  const mTarget = monthTarget(pp, month);
  const score = dayScore(pp, day);
  const [showScore, setShowScore] = useState(false);
  const cats = activeCategories(pp);

  const last14 = range(addDays(day, -13), day);
  const weeks = Array.from({ length: 8 }, (_, i) => addDays(week, (i - 7) * 7));
  const months = Array.from({ length: 6 }, (_, i) => addMonths(month, i - 5));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3 rounded-3xl bg-ink-900 p-5 text-white">
        <div>
          <p className="text-sm text-white/60">{dayLabel(day, { weekday: "long", day: "numeric", month: "long" })}</p>
          <p className="mt-1 text-3xl font-bold">{fmtHours(hours(acts.filter((a) => a.date === day)))}</p>
          <p className="text-xs text-white/50">{acts.some((a) => a.date === day) ? "logged today" : "Nothing logged yet today"}</p>
        </div>
        <button type="button" onClick={onAdd} className="inline-flex items-center gap-1.5 rounded-xl bg-linear-to-br from-accent-from to-accent-to px-4 py-3 font-semibold text-white active:scale-95">
          <Icon name="plus" className="h-5 w-5" />
          Log
        </button>
      </div>

      {!acts.length && <Empty icon="calendar" title="No activity logged yet" text="Log what you did tonight. It takes two minutes, and every chart here fills in from your entries." action={<PrimaryButton onClick={onAdd}>Log first activity</PrimaryButton>} />}

      <div className="grid grid-cols-2 gap-3">
        <Stat label="This week" value={fmtHours(hours(weekActs))} hint={`${pct(hours(weekActs), wTarget) ?? "–"}% of ${fmtHours(wTarget)}`} tip="Hours logged Monday–Sunday vs the sum of category weekly targets" />
        <Stat label="This month" value={fmtHours(hours(monthActs))} hint={`${pct(hours(monthActs), mTarget) ?? "–"}% of ${fmtHours(mTarget)}`} tip="Month target = each day gets a seventh of its week's target" />
        <Stat label="Active days" value={`${activeDays(weekActs)}/7`} hint={`${activeDays(monthActs)} this month`} tip="Days with at least one entry. Days with no entry are 'not logged', not zero." />
        <Stat label="Tasks completed" value={completedCount(acts)} hint={`${completedCount(monthActs)} this month`} />
        <Stat label="Avg per active day" value={activeDays(monthActs) ? fmtHours(hours(monthActs) / activeDays(monthActs)) : "–"} hint="this month" tip="Month hours ÷ days with entries (unlogged days are excluded)" />
        <button type="button" onClick={() => setShowScore(true)} className="text-left">
          <Stat label="Today's score" value={score.score ?? "–"} hint={score.score === null ? score.reason : "Tap for breakdown"} />
        </button>
      </div>

      <Sheet open={showScore} title="Today's productivity score" onClose={() => setShowScore(false)}>
        <ScoreBreakdown pp={pp} day={day} />
      </Sheet>

      <div>
        <p className="mb-2 text-sm font-medium text-ink-900/50">Categories this week</p>
        <ul className="grid gap-3 sm:grid-cols-2">
          {cats.map((c) => {
            const cw = ofCategory(weekActs, c.id);
            const target = targetFor(c, week);
            const p = pct(hours(cw), target);
            return (
              <li key={c.id}>
                <button type="button" onClick={() => onCategory(c.id)} className={`${card} flex w-full flex-col gap-2 text-left active:scale-[0.99]`}>
                  <span className="flex items-center justify-between gap-2">
                    <span className="truncate font-semibold">{c.name}</span>
                    <span className="text-sm font-bold">{p ?? "–"}%</span>
                  </span>
                  <Progress value={p} label={`${c.name} weekly progress`} />
                  <span className="flex justify-between text-xs text-ink-900/55">
                    <span>{fmtHours(hours(cw))} of {fmtHours(target)}</span>
                    <span>{fmtHours(hours(ofCategory(monthActs, c.id)))} month · {completedCount(ofCategory(monthActs, c.id))} done</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      {acts.length > 0 && (
        <>
          <Panel title="Daily hours · last 14 days" tip="Dashed = no entry that day (not logged), faint = logged with 0 hours">
            <Bars
              caption="Productive hours per day over the last 14 days"
              labelEvery={2}
              data={last14.map((d) => {
                const da = acts.filter((a) => a.date === d);
                return { key: d, label: dayLabel(d, { day: "numeric" }), value: hours(da), missing: !da.length, title: `${dayLabel(d)}: ${da.length ? fmtHours(hours(da)) : "not logged"}` };
              })}
            />
          </Panel>
          <Panel title="Weekly hours · last 8 weeks">
            <Bars
              caption="Productive hours per week over the last 8 weeks"
              data={weeks.map((w) => {
                const h = hours(between(acts, w, addDays(w, 6)));
                return { key: w, label: dayLabel(w, { day: "numeric", month: "short" }), value: h, title: `Week of ${dayLabel(w)}: ${fmtHours(h)} of ${fmtHours(weekTarget(pp, w))}` };
              })}
            />
          </Panel>
          <Panel title="Monthly hours · last 6 months">
            <Bars
              caption="Productive hours per month over the last 6 months"
              data={months.map((mo) => {
                const h = hours(inMonth(acts, mo));
                return { key: mo, label: new Date(`${mo}-01T00:00`).toLocaleDateString(undefined, { month: "short" }), value: h, title: `${monthLabel(mo)}: ${fmtHours(h)}` };
              })}
            />
          </Panel>
          <Panel title="Target vs actual · this week" tip="Bar = hours logged, tick = weekly target">
            <TargetRows rows={cats.map((c) => ({ key: c.id, label: c.name, actual: hours(ofCategory(weekActs, c.id)), target: targetFor(c, week) }))} />
          </Panel>
          <Panel title="Time distribution · this month">
            <Distribution pp={pp} acts={monthActs} />
          </Panel>
        </>
      )}
    </div>
  );
}

function Distribution({ pp, acts }: { pp: PP; acts: Activity[] }) {
  const total = hours(acts);
  if (!total) return <p className="text-sm text-ink-900/45">No hours logged in this period.</p>;
  const rows = pp.categories.map((c) => ({ c, h: hours(ofCategory(acts, c.id)) })).filter((r) => r.h > 0).sort((a, b) => b.h - a.h);
  return (
    <ul className="flex flex-col gap-2.5">
      {rows.map(({ c, h }) => (
        <li key={c.id} title={`${c.name}: ${fmtHours(h)} (${Math.round((h / total) * 100)}%)`}>
          <div className="flex justify-between text-sm">
            <span className="truncate">{c.name}</span>
            <span className="shrink-0 text-xs text-ink-900/60">{fmtHours(h)} · {Math.round((h / total) * 100)}%</span>
          </div>
          <span className="mt-1 block h-2 rounded-full bg-ink-900/5">
            <span className="block h-full rounded-full bg-accent" style={{ width: `${(h / total) * 100}%` }} />
          </span>
        </li>
      ))}
    </ul>
  );
}

function ScoreBreakdown({ pp, day }: { pp: PP; day: string }) {
  const s = dayScore(pp, day);
  const total = s.parts.reduce((a, p) => a + p.weight, 0) || 1;
  return (
    <div className="flex flex-col gap-3">
      <div className="rounded-2xl bg-paper-warm p-4 text-center">
        <p className="text-4xl font-bold">{s.score ?? "–"}</p>
        <p className="text-sm text-ink-900/55">{s.score === null ? s.reason : "out of 100"}</p>
      </div>
      <ul className="divide-y divide-ink-900/5">
        {s.parts.map((p) => (
          <li key={p.key} className="py-3">
            <div className="flex justify-between gap-2 text-sm font-semibold">
              <span>{p.label} <span className="font-normal text-ink-900/45">· weight {Math.round((p.weight / total) * 100)}%</span></span>
              <span>{p.value === null ? "n/a" : `+${Math.round(((p.value * p.weight) / total) * 100)}`}</span>
            </div>
            <p className="mt-0.5 text-xs text-ink-900/55">{p.explain}</p>
          </li>
        ))}
      </ul>
      <p className="text-xs text-ink-900/50">Score = Σ (part × weight) ÷ Σ weights. Hours are capped at the day&apos;s available time (weekday {pp.settings.weekdayHours}h, weekend {pp.settings.weekendHours}h), so extra hours alone can&apos;t raise it. Change the weights under Categories → Score settings.</p>
    </div>
  );
}

// ---------------- Daily log ----------------

function ActivityForm({ pp, activity, onDone }: { pp: PP; activity?: Activity; onDone: () => void }) {
  const cats = activeCategories(pp);
  const [f, setF] = useState<ActivityInput>(() =>
    activity ?? { date: today(), categoryId: cats[0]?.id ?? "", title: "", description: "", minutes: 60, output: "", status: "completed", nextAction: "", notes: "", outcomes: {} }
  );
  const [error, setError] = useState("");
  const [more, setMore] = useState(!!activity && !!(activity.description || activity.nextAction || activity.notes));
  const submitted = useRef(false);
  const cat = pp.categories.find((c) => c.id === f.categoryId);
  const set = (patch: Partial<ActivityInput>) => setF((x) => ({ ...x, ...patch }));
  const h = Math.floor(f.minutes / 60);
  const mm = f.minutes % 60;

  const submit = () => {
    if (submitted.current) return; // a double tap can't save twice
    const title = f.title.trim();
    if (!f.categoryId) return setError("Pick a category.");
    if (!title) return setError("Give the activity a short title.");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(f.date) || f.date > today()) return setError("Pick a date that isn't in the future.");
    if (!Number.isFinite(f.minutes) || f.minutes < 0 || f.minutes > 24 * 60) return setError("Time must be between 0 and 24 hours.");
    const dayTotal = pp.activities.filter((a) => a.date === f.date && a.id !== activity?.id).reduce((s, a) => s + a.minutes, 0) + f.minutes;
    if (dayTotal > 24 * 60) return setError(`That makes ${fmtHours(dayTotal / 60)} on ${dayLabel(f.date)}, more than a day has.`);
    const dupe = !activity && pp.activities.some((a) => a.date === f.date && a.categoryId === f.categoryId && a.title.trim().toLowerCase() === title.toLowerCase() && a.minutes === f.minutes);
    if (dupe && !confirm("An identical entry already exists for this day. Save another one?")) return;
    submitted.current = true;
    const outcomes = Object.fromEntries(Object.entries(f.outcomes).filter(([k, v]) => v > 0 && cat?.metrics.some((m) => m.key === k)));
    saveActivity({ ...f, title, outcomes, output: f.output.trim(), description: f.description.trim(), nextAction: f.nextAction.trim(), notes: f.notes.trim() }, activity?.id);
    onDone();
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="flex flex-col gap-3"
      noValidate
    >
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Category">
        {cats.map((c) => (
          <button key={c.id} type="button" role="radio" aria-checked={f.categoryId === c.id} onClick={() => set({ categoryId: c.id })} className={`rounded-full px-3 py-1.5 text-sm font-semibold ring-1 ${f.categoryId === c.id ? "bg-ink-900 text-white ring-ink-900" : "bg-paper-warm ring-ink-900/10"}`}>
            {c.name}
          </button>
        ))}
      </div>
      <label className="text-sm font-semibold">
        What did you work on?
        <input autoFocus value={f.title} onChange={(e) => set({ title: e.target.value })} maxLength={120} placeholder="e.g. Sliding window problems" className={`${input} mt-1`} />
      </label>
      <div className="grid grid-cols-[1fr_auto_auto] items-end gap-2">
        <label className="text-sm font-semibold">
          Date
          <input type="date" value={f.date} max={today()} onChange={(e) => set({ date: e.target.value })} className={`${input} mt-1`} />
        </label>
        <label className="w-20 text-sm font-semibold">
          Hours
          <input type="number" inputMode="numeric" min={0} max={24} value={h} onChange={(e) => set({ minutes: Math.max(0, Number(e.target.value) || 0) * 60 + mm })} className={`${input} mt-1`} />
        </label>
        <label className="w-20 text-sm font-semibold">
          Min
          <input type="number" inputMode="numeric" min={0} max={59} step={5} value={mm} onChange={(e) => set({ minutes: h * 60 + Math.min(59, Math.max(0, Number(e.target.value) || 0)) })} className={`${input} mt-1`} />
        </label>
      </div>
      <label className="text-sm font-semibold">
        Output achieved
        <input value={f.output} onChange={(e) => set({ output: e.target.value })} maxLength={300} placeholder="The actual result, e.g. solved 3 mediums" className={`${input} mt-1`} />
      </label>
      <div className="grid grid-cols-3 gap-1.5" role="radiogroup" aria-label="Status">
        {(Object.keys(STATUS_LABEL) as Status[]).map((s) => (
          <button key={s} type="button" role="radio" aria-checked={f.status === s} onClick={() => set({ status: s })} className={`rounded-xl px-2 py-2 text-xs font-semibold ring-1 ${f.status === s ? "bg-ink-900 text-white ring-ink-900" : "bg-paper-warm ring-ink-900/10"}`}>
            {STATUS_LABEL[s]}
          </button>
        ))}
      </div>
      {cat && cat.metrics.length > 0 && (
        <fieldset className="rounded-2xl bg-paper-warm p-3">
          <legend className="sr-only">Outcomes</legend>
          <p className="mb-2 text-xs font-semibold text-ink-900/55">Outcomes (optional, leave blank if none)</p>
          <div className="grid grid-cols-2 gap-2">
            {cat.metrics.map((m) => (
              <label key={m.key} className="flex items-center justify-between gap-2 text-xs">
                <span className="min-w-0">{m.label}</span>
                <input
                  type="number"
                  inputMode="decimal"
                  min={0}
                  value={f.outcomes[m.key] ?? ""}
                  onChange={(e) => set({ outcomes: { ...f.outcomes, [m.key]: Math.max(0, Number(e.target.value) || 0) } })}
                  className="w-16 shrink-0 rounded-lg bg-white px-2 py-1.5 text-right text-sm outline-none focus:ring-2 focus:ring-accent"
                />
              </label>
            ))}
          </div>
        </fieldset>
      )}
      {more ? (
        <>
          <label className="text-sm font-semibold">
            Work description
            <textarea value={f.description} onChange={(e) => set({ description: e.target.value })} rows={3} maxLength={2000} className={`${input} mt-1 resize-none`} />
          </label>
          <label className="text-sm font-semibold">
            Next action
            <input value={f.nextAction} onChange={(e) => set({ nextAction: e.target.value })} maxLength={300} placeholder="What to pick up next" className={`${input} mt-1`} />
          </label>
          <label className="text-sm font-semibold">
            Notes
            <textarea value={f.notes} onChange={(e) => set({ notes: e.target.value })} rows={2} maxLength={2000} className={`${input} mt-1 resize-none`} />
          </label>
        </>
      ) : (
        <button type="button" onClick={() => setMore(true)} className="self-start text-sm font-semibold text-accent">+ Description, next action, notes</button>
      )}
      {error && <p role="alert" className="rounded-xl bg-orange-100 px-3 py-2 text-sm text-orange-800">{error}</p>}
      <button type="submit" className="w-full rounded-xl bg-ink-900 py-3 font-semibold text-white">{activity ? "Save changes" : "Save activity"}</button>
    </form>
  );
}

function DailyLog({ pp, onAdd, onEdit }: { pp: PP; onAdd: () => void; onEdit: (a: Activity) => void }) {
  const [view, setView] = useState<"list" | "calendar">("list");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [status, setStatus] = useState("");
  const [month, setMonth] = useState(monthOf(today()));
  const syncing = usePPSyncing();

  const filtered = pp.activities.filter((a) => (!from || a.date >= from) && (!to || a.date <= to) && (!categoryId || a.categoryId === categoryId) && (!status || a.status === status));
  const days = [...new Set(filtered.map((a) => a.date))].sort().reverse();
  const filtering = from || to || categoryId || status;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex rounded-xl bg-white p-1 ring-1 ring-ink-900/5">
          {(["list", "calendar"] as const).map((v) => (
            <button key={v} type="button" onClick={() => setView(v)} aria-pressed={view === v} className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-sm font-semibold ${view === v ? "bg-ink-900 text-white" : "text-ink-900/60"}`}>
              <Icon name={v === "list" ? "list" : "calendar"} className="h-4 w-4" />
              {v === "list" ? "List" : "Calendar"}
            </button>
          ))}
        </div>
        <PrimaryButton onClick={onAdd}>Log activity</PrimaryButton>
      </div>
      <p className="text-xs text-ink-900/45" aria-live="polite">{syncing ? "Syncing…" : "All changes saved"}</p>

      {view === "calendar" ? (
        <>
          <Stepper label={monthLabel(month)} onPrev={() => setMonth(addMonths(month, -1))} onNext={() => setMonth(addMonths(month, 1))} nextDisabled={month >= monthOf(today())} />
          <Calendar
            pp={pp}
            month={month}
            onPick={(d) => {
              setFrom(d);
              setTo(d);
              setView("list");
            }}
          />
        </>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2">
            <label className="text-xs font-semibold text-ink-900/55">From<input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className={`${input} mt-1`} /></label>
            <label className="text-xs font-semibold text-ink-900/55">To<input type="date" value={to} onChange={(e) => setTo(e.target.value)} className={`${input} mt-1`} /></label>
            <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} aria-label="Filter by category" className={input}>
              <option value="">All categories</option>
              {pp.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status" className={input}>
              <option value="">Any status</option>
              {(Object.keys(STATUS_LABEL) as Status[]).map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
            </select>
          </div>
          {filtering && (
            <button type="button" onClick={() => (setFrom(""), setTo(""), setCategoryId(""), setStatus(""))} className="self-start text-sm font-semibold text-accent">Clear filters</button>
          )}
          {!days.length ? (
            <Empty icon="list" title={filtering ? "No entries match" : "Nothing logged yet"} text={filtering ? "Try a wider date range or another category." : "Tonight, log what you worked on. Add one entry per piece of work."} action={!filtering && <PrimaryButton onClick={onAdd}>Log activity</PrimaryButton>} />
          ) : (
            days.map((d) => <DayGroup key={d} pp={pp} day={d} acts={filtered.filter((a) => a.date === d)} onEdit={onEdit} />)
          )}
        </>
      )}
    </div>
  );
}

function DayGroup({ pp, day, acts, onEdit }: { pp: PP; day: string; acts: Activity[]; onEdit: (a: Activity) => void }) {
  const byCat = [...new Set(acts.map((a) => a.categoryId))].map((id) => `${catName(pp, id)} ${fmtHours(hours(ofCategory(acts, id)))}`);
  return (
    <section className={card}>
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="font-semibold">{dayLabel(day)}</h3>
        <span className="text-sm font-bold">{fmtHours(hours(acts))}</span>
      </div>
      <p className="mt-0.5 text-xs text-ink-900/50">{byCat.join(" · ")}</p>
      <ul className="mt-3 flex flex-col divide-y divide-ink-900/5">
        {[...acts].sort((a, b) => a.createdAt - b.createdAt).map((a) => (
          <li key={a.id} className="flex items-start gap-3 py-2.5">
            <Icon name={a.status === "completed" ? "checkCircle" : a.status === "partial" ? "pencil" : "circle"} className={`mt-0.5 h-5 w-5 shrink-0 ${a.status === "completed" ? "text-emerald-600" : "text-accent"}`} />
            <div className="min-w-0 flex-1">
              <p className="font-medium break-words">{a.title}</p>
              <p className="text-xs text-ink-900/50">{catName(pp, a.categoryId)} · {fmtHours(a.minutes / 60)} · {STATUS_LABEL[a.status]}</p>
              {a.output && <p className="mt-1 text-sm text-ink-900/75">→ {a.output}</p>}
              {Object.keys(a.outcomes).length > 0 && (
                <p className="mt-1 text-xs text-ink-900/55">
                  {Object.entries(a.outcomes).map(([k, v]) => `${pp.categories.find((c) => c.id === a.categoryId)?.metrics.find((m) => m.key === k)?.label ?? k}: ${v}`).join(" · ")}
                </p>
              )}
              {a.nextAction && <p className="mt-1 text-xs text-ink-900/55">Next: {a.nextAction}</p>}
            </div>
            <div className="flex shrink-0">
              <button type="button" onClick={() => onEdit(a)} aria-label={`Edit ${a.title}`} className="grid h-9 w-9 place-items-center rounded-full text-ink-900/50 active:bg-paper-warm"><Icon name="pencil" className="h-4 w-4" /></button>
              <button type="button" onClick={() => confirm(`Delete "${a.title}"? This can't be undone.`) && removeActivity(a.id)} aria-label={`Delete ${a.title}`} className="grid h-9 w-9 place-items-center rounded-full text-ink-900/50 active:bg-paper-warm"><Icon name="trash" className="h-4 w-4" /></button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Calendar({ pp, month, onPick }: { pp: PP; month: string; onPick: (day: string) => void }) {
  const days = monthDays(month);
  const lead = (new Date(`${days[0]}T00:00Z`).getUTCDay() + 6) % 7;
  const t = today();
  return (
    <div className={card}>
      <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-semibold text-ink-900/40">
        {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => <span key={i}>{d}</span>)}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-1">
        {Array.from({ length: lead }, (_, i) => <span key={`pad-${i}`} />)}
        {days.map((d) => {
          const acts = pp.activities.filter((a) => a.date === d);
          const h = hours(acts);
          return (
            <button
              key={d}
              type="button"
              disabled={d > t}
              onClick={() => onPick(d)}
              title={`${dayLabel(d)}: ${acts.length ? fmtHours(h) : "not logged"}`}
              className={`flex aspect-square flex-col items-center justify-center rounded-xl text-xs disabled:opacity-30 ${acts.length ? (h > 0 ? "bg-accent/15 font-semibold" : "bg-ink-900/5") : "ring-1 ring-ink-900/5"} ${d === t ? "ring-2 ring-accent" : ""}`}
            >
              <span>{Number(d.slice(8))}</span>
              <span className="text-[9px] text-ink-900/60">{acts.length ? fmtHours(h) : ""}</span>
            </button>
          );
        })}
      </div>
      <p className="mt-3 text-xs text-ink-900/45">Shaded = hours logged, grey = logged with 0 hours, outline = not logged. Tap a day to see its entries.</p>
    </div>
  );
}

// ---------------- Categories ----------------

function Categories({ pp, openId, onOpen, onEdit }: { pp: PP; openId: string | null; onOpen: (id: string | null) => void; onEdit: (a: Activity) => void }) {
  const [editing, setEditing] = useState<Category | "new" | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const week = weekStart(today());
  const open = pp.categories.find((c) => c.id === openId);
  const list = pp.categories.filter((c) => showArchived || !c.archived);

  const editor = (
    <Sheet open={!!editing} title={editing === "new" ? "New category" : "Edit category"} onClose={() => setEditing(null)}>
      {editing && <CategoryForm category={editing === "new" ? undefined : editing} week={week} onDone={() => setEditing(null)} />}
    </Sheet>
  );

  if (open) return (<><CategoryDetail pp={pp} c={open} onBack={() => onOpen(null)} onEditCategory={() => setEditing(open)} onEdit={onEdit} />{editor}</>);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <label className="flex items-center gap-2 text-sm text-ink-900/60">
          <input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} className="accent-accent" />
          Show archived
        </label>
        <PrimaryButton onClick={() => setEditing("new")}>Category</PrimaryButton>
      </div>
      <ul className="flex flex-col gap-3">
        {list.map((c) => {
          const wh = hours(ofCategory(between(pp.activities, week, addDays(week, 6)), c.id));
          const p = pct(wh, targetFor(c, week));
          return (
            <li key={c.id}>
              <button type="button" onClick={() => onOpen(c.id)} className={`${card} flex w-full items-center gap-3 text-left active:scale-[0.99] ${c.archived ? "opacity-60" : ""}`}>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{c.name}{c.archived && " · archived"}</span>
                  <span className="block truncate text-xs text-ink-900/50">{c.description}</span>
                  <span className="mt-2 block"><Progress value={p} label={`${c.name} weekly progress`} /></span>
                  <span className="mt-1 block text-xs text-ink-900/55">{fmtHours(wh)} of {fmtHours(targetFor(c, week))} this week</span>
                </span>
                <Icon name="arrow" className="h-5 w-5 shrink-0 text-ink-900/30" />
              </button>
            </li>
          );
        })}
      </ul>
      <SettingsPanel settings={pp.settings} />
      {editor}
    </div>
  );
}

function CategoryDetail({ pp, c, onBack, onEditCategory, onEdit }: { pp: PP; c: Category; onBack: () => void; onEditCategory: () => void; onEdit: (a: Activity) => void }) {
  const day = today();
  const week = weekStart(day);
  const month = monthOf(day);
  const acts = ofCategory(pp.activities, c.id);
  const weekActs = between(acts, week, addDays(week, 6));
  const monthActs = inMonth(acts, month);
  const wo = outcomeTotals(weekActs);
  const mo = outcomeTotals(monthActs);
  const all = outcomeTotals(acts);
  const accuracy = all.attempted ? Math.round(((all.solved ?? 0) / all.attempted) * 100) : null;
  const recent = [...acts].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt).slice(0, 10);
  const weeks = Array.from({ length: 8 }, (_, i) => addDays(week, (i - 7) * 7));

  return (
    <div className="flex flex-col gap-4">
      <button type="button" onClick={onBack} className="inline-flex items-center gap-1.5 self-start text-sm font-semibold text-ink-900/60">
        <Icon name="arrow" className="h-4 w-4 rotate-180" />
        All categories
      </button>
      <div className="rounded-3xl bg-ink-900 p-5 text-white">
        <div className="flex items-start justify-between gap-2">
          <p className="text-xl font-bold break-words">{c.name}</p>
          <button type="button" onClick={onEditCategory} aria-label="Edit category" className="-m-2 grid h-9 w-9 place-items-center rounded-full text-white/60 active:bg-white/10"><Icon name="pencil" className="h-5 w-5" /></button>
        </div>
        <p className="mt-1 text-sm text-white/60">{c.description}</p>
        <p className="mt-3 text-sm">{fmtHours(hours(weekActs))} of {fmtHours(targetFor(c, week))} this week · {pct(hours(weekActs), targetFor(c, week)) ?? "–"}%</p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Stat label="This month" value={fmtHours(hours(monthActs))} hint={`target ${fmtHours(monthTarget(pp, month, c.id))}`} />
        <Stat label="Completed" value={completedCount(monthActs)} hint={`${monthActs.length} entries this month`} />
        {accuracy !== null && <Stat label="Accuracy" value={`${accuracy}%`} hint="solved ÷ attempted, all time" />}
        <Stat label="Active days" value={activeDays(monthActs)} hint="this month" />
      </div>
      <Panel title="Weekly hours · last 8 weeks">
        <Bars caption={`${c.name} hours per week`} data={weeks.map((w) => { const h = hours(between(acts, w, addDays(w, 6))); return { key: w, label: dayLabel(w, { day: "numeric", month: "short" }), value: h, title: `Week of ${dayLabel(w)}: ${fmtHours(h)} of ${fmtHours(targetFor(c, w))}` }; })} />
      </Panel>
      {c.metrics.length > 0 && (
        <Panel title="Outcomes">
          <table className="w-full text-sm">
            <thead><tr className="text-left text-xs text-ink-900/45"><th className="pb-2 font-medium">Metric</th><th className="pb-2 text-right font-medium">Week</th><th className="pb-2 text-right font-medium">Month</th><th className="pb-2 text-right font-medium">All</th></tr></thead>
            <tbody className="divide-y divide-ink-900/5">
              {c.metrics.map((m) => (
                <tr key={m.key}><td className="py-1.5">{m.label}</td><td className="text-right">{wo[m.key] ?? 0}</td><td className="text-right">{mo[m.key] ?? 0}</td><td className="text-right font-semibold">{all[m.key] ?? 0}</td></tr>
              ))}
            </tbody>
          </table>
        </Panel>
      )}
      <Panel title="Recent entries">
        {!recent.length ? <p className="text-sm text-ink-900/45">No entries in this category yet.</p> : (
          <ul className="divide-y divide-ink-900/5">
            {recent.map((a) => (
              <li key={a.id}>
                <button type="button" onClick={() => onEdit(a)} className="flex w-full justify-between gap-2 py-2 text-left text-sm">
                  <span className="min-w-0 truncate">{a.title}</span>
                  <span className="shrink-0 text-xs text-ink-900/50">{dayLabel(a.date, { day: "numeric", month: "short" })} · {fmtHours(a.minutes / 60)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}

function CategoryForm({ category, week, onDone }: { category?: Category; week: string; onDone: () => void }) {
  const [name, setName] = useState(category?.name ?? "");
  const [description, setDescription] = useState(category?.description ?? "");
  const [target, setTarget] = useState(category ? targetFor(category, week) : 3);
  const [metrics, setMetrics] = useState<Metric[]>(category?.metrics ?? []);
  const [error, setError] = useState("");

  const save = (archived = category?.archived) => {
    if (!name.trim()) return setError("Give the category a name.");
    if (!(target >= 0 && target <= 100)) return setError("Weekly target must be 0–100 hours.");
    // Metric keys never change once made, so renaming a metric keeps its history.
    const clean = metrics.map((m) => ({ ...m, label: m.label.trim() })).filter((m) => m.label);
    saveCategory({ id: category?.id ?? crypto.randomUUID(), name: name.trim(), description: description.trim(), hours: target, metrics: clean, archived });
    onDone();
  };

  return (
    <form onSubmit={(e) => (e.preventDefault(), save())} className="flex flex-col gap-3" noValidate>
      <label className="text-sm font-semibold">Name<input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} className={`${input} mt-1`} /></label>
      <label className="text-sm font-semibold">Description<input value={description} onChange={(e) => setDescription(e.target.value)} maxLength={200} className={`${input} mt-1`} /></label>
      <label className="text-sm font-semibold">
        Weekly target (hours)
        <input type="number" min={0} max={100} step={0.5} value={target} onChange={(e) => setTarget(Number(e.target.value))} className={`${input} mt-1`} />
        {category && <span className="mt-1 block text-xs font-normal text-ink-900/50">Applies from this week. Past weeks keep their old target.</span>}
      </label>
      <div>
        <p className="text-sm font-semibold">Outcome metrics</p>
        <ul className="mt-1 flex flex-col gap-2">
          {metrics.map((m, i) => (
            <li key={m.key} className="flex gap-2">
              <input value={m.label} onChange={(e) => setMetrics(metrics.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} maxLength={60} aria-label="Metric name" className={input} />
              <button type="button" onClick={() => setMetrics(metrics.filter((_, j) => j !== i))} aria-label={`Remove ${m.label}`} className="grid w-10 shrink-0 place-items-center rounded-xl text-ink-900/50"><Icon name="trash" className="h-4 w-4" /></button>
            </li>
          ))}
        </ul>
        <button type="button" onClick={() => setMetrics([...metrics, { key: crypto.randomUUID().slice(0, 8), label: "" }])} className="mt-2 text-sm font-semibold text-accent">+ Add metric</button>
      </div>
      {error && <p role="alert" className="rounded-xl bg-orange-100 px-3 py-2 text-sm text-orange-800">{error}</p>}
      <button type="submit" className="w-full rounded-xl bg-ink-900 py-3 font-semibold text-white">Save</button>
      {category && (
        <button type="button" onClick={() => save(!category.archived)} className="text-sm font-semibold text-orange-700">
          {category.archived ? "Restore category" : "Archive category (entries are kept)"}
        </button>
      )}
    </form>
  );
}

function SettingsPanel({ settings }: { settings: Settings }) {
  const [s, setS] = useState(settings);
  const [saved, setSaved] = useState(false);
  const num = (v: string) => Math.max(0, Math.min(100, Number(v) || 0));
  const w = s.weights;
  return (
    <Panel title="Score settings" tip="Daily available time sets the hours part of the score. Weights are relative and normalised to 100.">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          saveSettings(s);
          setSaved(true);
        }}
        className="flex flex-col gap-3"
      >
        <div className="grid grid-cols-2 gap-2">
          <label className="text-xs font-semibold text-ink-900/60">Weekday hours<input type="number" min={0} max={24} step={0.5} value={s.weekdayHours} onChange={(e) => (setSaved(false), setS({ ...s, weekdayHours: Math.min(24, num(e.target.value)) }))} className={`${input} mt-1`} /></label>
          <label className="text-xs font-semibold text-ink-900/60">Weekend hours<input type="number" min={0} max={24} step={0.5} value={s.weekendHours} onChange={(e) => (setSaved(false), setS({ ...s, weekendHours: Math.min(24, num(e.target.value)) }))} className={`${input} mt-1`} /></label>
          {([["hours", "Hours weight"], ["tasks", "Tasks weight"], ["consistency", "Consistency weight"], ["goals", "Target pace weight"]] as const).map(([k, label]) => (
            <label key={k} className="text-xs font-semibold text-ink-900/60">{label}<input type="number" min={0} max={100} value={w[k]} onChange={(e) => (setSaved(false), setS({ ...s, weights: { ...w, [k]: num(e.target.value) } }))} className={`${input} mt-1`} /></label>
          ))}
        </div>
        <button type="submit" className="rounded-xl bg-ink-900 py-2.5 text-sm font-semibold text-white">{saved ? "Saved" : "Save settings"}</button>
      </form>
    </Panel>
  );
}

// ---------------- Analytics: weekly review + monthly ----------------

function Analytics({ pp }: { pp: PP }) {
  const [tab, setTab] = useState<"week" | "month">("week");
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 rounded-xl bg-white p-1 ring-1 ring-ink-900/5">
        {(["week", "month"] as const).map((t) => (
          <button key={t} type="button" onClick={() => setTab(t)} aria-pressed={tab === t} className={`rounded-lg py-1.5 text-sm font-semibold ${tab === t ? "bg-ink-900 text-white" : "text-ink-900/60"}`}>
            {t === "week" ? "Weekly review" : "Monthly"}
          </button>
        ))}
      </div>
      {tab === "week" ? <WeeklyReview pp={pp} /> : <Monthly pp={pp} />}
    </div>
  );
}

function WeeklyReview({ pp }: { pp: PP }) {
  const current = weekStart(today());
  const [week, setWeek] = useState(current);
  const end = addDays(week, 6);
  const acts = between(pp.activities, week, end);
  const prev = between(pp.activities, addDays(week, -7), addDays(week, -1));
  const target = weekTarget(pp, week);
  const cats = activeCategories(pp).map((c) => ({ c, h: hours(ofCategory(acts, c.id)), t: targetFor(c, week) }));
  const ranked = [...cats].sort((a, b) => b.h - a.h);

  return (
    <div className="flex flex-col gap-4">
      <Stepper label={`${dayLabel(week, { day: "numeric", month: "short" })} – ${dayLabel(end, { day: "numeric", month: "short" })}`} onPrev={() => setWeek(addDays(week, -7))} onNext={() => setWeek(addDays(week, 7))} nextDisabled={week >= current} />
      <div className="grid grid-cols-2 gap-3">
        <Stat label="Hours vs target" value={`${fmtHours(hours(acts))}`} hint={`${pct(hours(acts), target) ?? "–"}% of ${fmtHours(target)}`} />
        <Stat label="vs previous week" value={fmtHours(hours(prev))} hint={delta(hours(acts), hours(prev))} />
        <Stat label="Tasks completed" value={completedCount(acts)} hint={`${acts.length} entries`} />
        <Stat label="Avg score" value={avgScore(pp, range(week, end)) ?? "–"} hint="days with entries only" />
        <Stat label="Most productive" value={<span className="text-base">{acts.length ? ranked[0].c.name : "–"}</span>} hint={acts.length ? fmtHours(ranked[0].h) : undefined} />
        <Stat label="Least active" value={<span className="text-base">{acts.length ? ranked.at(-1)!.c.name : "–"}</span>} hint={acts.length ? fmtHours(ranked.at(-1)!.h) : undefined} />
      </div>
      <Panel title="Daily consistency" tip="Filled = entries logged that day">
        <ol className="flex justify-between">
          {range(week, end).map((d) => {
            const da = acts.filter((a) => a.date === d);
            return (
              <li key={d} className="flex flex-col items-center gap-1 text-[10px] text-ink-900/50" title={`${dayLabel(d)}: ${da.length ? fmtHours(hours(da)) : "not logged"}`}>
                <span className={`grid h-8 w-8 place-items-center rounded-full text-[10px] font-semibold ${da.length ? "bg-accent text-white" : "ring-1 ring-dashed ring-ink-900/20"}`}>{da.length ? fmtHours(hours(da)).replace(/ .*/, "") : ""}</span>
                {dayLabel(d, { weekday: "narrow" })}
              </li>
            );
          })}
        </ol>
      </Panel>
      <Panel title="Categories vs targets">
        <TargetRows rows={cats.map(({ c, h, t }) => ({ key: c.id, label: c.name, actual: h, target: t, sub: `${completedCount(ofCategory(acts, c.id))} done` }))} />
      </Panel>
      <OutcomesPanel pp={pp} acts={acts} previous={prev} />
      <ReviewForm key={week} pp={pp} week={week} />
    </div>
  );
}

// Outcome keys belong to a category ("topics" exists in two), so totals are summed per category. Only metrics with a value show.
function OutcomesPanel({ pp, acts, previous }: { pp: PP; acts: Activity[]; previous: Activity[] }) {
  const groups = pp.categories
    .map((c) => {
      const now = outcomeTotals(ofCategory(acts, c.id));
      const before = outcomeTotals(ofCategory(previous, c.id));
      return { c, rows: c.metrics.filter((m) => now[m.key] || before[m.key]).map((m) => ({ m, now: now[m.key] ?? 0, before: before[m.key] ?? 0 })) };
    })
    .filter((g) => g.rows.length);
  return (
    <Panel title="Outcomes achieved" tip="Measurable results from your entries, kept separate from hours. Previous = the period before.">
      {!groups.length ? (
        <p className="text-sm text-ink-900/45">No outcomes recorded in this period.</p>
      ) : (
        <div className="flex flex-col gap-4">
          {groups.map(({ c, rows }) => (
            <table key={c.id} className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-ink-900/45">
                  <th className="pb-1 font-semibold text-ink-900/70">{c.name}</th>
                  <th className="pb-1 text-right font-medium">Now</th>
                  <th className="pb-1 text-right font-medium">Previous</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-900/5">
                {rows.map(({ m, now, before }) => (
                  <tr key={m.key}>
                    <td className="py-1.5">{m.label}</td>
                    <td className="text-right font-semibold">{now}</td>
                    <td className="text-right text-ink-900/50">{before}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ))}
        </div>
      )}
    </Panel>
  );
}

function ReviewForm({ pp, week }: { pp: PP; week: string }) {
  const existing = pp.reviews.find((r) => r.weekStart === week);
  const [r, setR] = useState({ wentWell: existing?.wentWell ?? "", improve: existing?.improve ?? "", priorities: existing?.priorities ?? "" });
  const [saved, setSaved] = useState(false);
  const fields = [["wentWell", "What went well this week?"], ["improve", "What could I improve next week?"], ["priorities", "What are my priorities for the coming week?"]] as const;
  return (
    <Panel title="Reflection">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          saveReview({ weekStart: week, ...r });
          setSaved(true);
        }}
        className="flex flex-col gap-3"
      >
        {fields.map(([k, label]) => (
          <label key={k} className="text-sm font-semibold">
            {label}
            <textarea value={r[k]} onChange={(e) => (setSaved(false), setR({ ...r, [k]: e.target.value }))} rows={3} maxLength={2000} className={`${input} mt-1 resize-none`} />
          </label>
        ))}
        <button type="submit" disabled={!r.wentWell.trim() && !r.improve.trim() && !r.priorities.trim()} className="rounded-xl bg-ink-900 py-2.5 text-sm font-semibold text-white disabled:opacity-40">
          {saved ? "Saved" : existing ? "Update review" : "Save review"}
        </button>
        {existing && <p className="text-xs text-ink-900/45">Last saved {new Date(existing.updatedAt).toLocaleString()}</p>}
      </form>
    </Panel>
  );
}

function Monthly({ pp }: { pp: PP }) {
  const current = monthOf(today());
  const [month, setMonth] = useState(current);
  const acts = inMonth(pp.activities, month);
  const prevMonth = addMonths(month, -1);
  const prev = inMonth(pp.activities, prevMonth);
  const target = monthTarget(pp, month);
  const days = monthDays(month);
  const cats = activeCategories(pp);
  const best = cats.map((c) => ({ c, p: pct(hours(ofCategory(acts, c.id)), monthTarget(pp, month, c.id)) ?? 0 })).sort((a, b) => b.p - a.p)[0];
  const weeks = [...new Set(days.map(weekStart))];
  const months = Array.from({ length: 6 }, (_, i) => addMonths(month, i - 5));

  return (
    <div className="flex flex-col gap-4">
      <Stepper label={monthLabel(month)} onPrev={() => setMonth(prevMonth)} onNext={() => setMonth(addMonths(month, 1))} nextDisabled={month >= current} />
      <div className="grid grid-cols-2 gap-3">
        <Stat label="Productive hours" value={fmtHours(hours(acts))} hint={delta(hours(acts), hours(prev))} />
        <Stat label="Target achievement" value={`${pct(hours(acts), target) ?? "–"}%`} hint={`of ${fmtHours(target)}`} tip="Month target = each day gets a seventh of its week's target" />
        <Stat label="Active days" value={activeDays(acts)} hint={`of ${days.length}`} />
        <Stat label="Avg per active day" value={activeDays(acts) ? fmtHours(hours(acts) / activeDays(acts)) : "–"} />
        <Stat label="Tasks completed" value={completedCount(acts)} hint={`${completedCount(prev)} last month`} />
        <Stat label="Avg score" value={avgScore(pp, days) ?? "–"} hint="days with entries only" />
        <div className="col-span-2">
          <Stat label="Best-performing category" value={<span className="text-base">{acts.length && best ? best.c.name : "–"}</span>} hint={acts.length && best ? `${best.p}% of its monthly target` : "No entries this month"} />
        </div>
      </div>
      {!acts.length ? (
        <Empty icon="calendar" title={`Nothing logged in ${monthLabel(month)}`} text="Charts fill in from your daily entries." />
      ) : (
        <>
          <Panel title="Weeks in this month">
            <Bars caption="Hours per week within the month" data={weeks.map((w) => { const h = hours(between(acts, w, addDays(w, 6))); return { key: w, label: dayLabel(w < days[0] ? days[0] : w, { day: "numeric", month: "short" }), value: h, title: `Week of ${dayLabel(w)} (this month's days): ${fmtHours(h)}` }; })} />
          </Panel>
          <Panel title="Category hours vs monthly target" tip="Bar = hours, tick = monthly target">
            <TargetRows rows={cats.map((c) => ({ key: c.id, label: c.name, actual: hours(ofCategory(acts, c.id)), target: monthTarget(pp, month, c.id) }))} />
          </Panel>
          <Panel title="Time distribution">
            <Distribution pp={pp} acts={acts} />
          </Panel>
        </>
      )}
      <Panel title="Monthly hours · 6 months">
        <Bars caption="Productive hours per month" data={months.map((mo) => { const h = hours(inMonth(pp.activities, mo)); return { key: mo, label: new Date(`${mo}-01T00:00`).toLocaleDateString(undefined, { month: "short" }), value: h, title: `${monthLabel(mo)}: ${fmtHours(h)} of ${fmtHours(monthTarget(pp, mo))}` }; })} />
      </Panel>
      <Panel title="Monthly target achievement · 6 months">
        <Bars caption="Percent of monthly target achieved" format={(v) => `${Math.round(v)}%`} data={months.map((mo) => { const p = pct(hours(inMonth(pp.activities, mo)), monthTarget(pp, mo)) ?? 0; return { key: mo, label: new Date(`${mo}-01T00:00`).toLocaleDateString(undefined, { month: "short" }), value: p, title: `${monthLabel(mo)}: ${p}% of target` }; })} />
      </Panel>
      <OutcomesPanel pp={pp} acts={acts} previous={prev} />
    </div>
  );
}

// ---------------- Goals ----------------

function Goals({ pp }: { pp: PP }) {
  const [editing, setEditing] = useState<Goal | "new" | null>(null);
  const [filter, setFilter] = useState<"active" | "completed" | "all">("active");
  const t = today();
  const goals = pp.goals.filter((g) => filter === "all" || (filter === "active" ? g.status === "active" : g.status !== "active")).sort((a, b) => a.deadline.localeCompare(b.deadline));

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <select value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)} aria-label="Filter goals" className="rounded-xl bg-white px-3 py-2 text-sm font-semibold ring-1 ring-ink-900/10">
          <option value="active">Active</option>
          <option value="completed">Completed & dropped</option>
          <option value="all">All goals</option>
        </select>
        <PrimaryButton onClick={() => setEditing("new")}>Goal</PrimaryButton>
      </div>
      {!goals.length ? (
        <Empty icon="target" title={filter === "active" ? "No active goals" : "No goals here"} text="e.g. Solve 30 DSA problems this month. Link a goal to an outcome and it tracks itself from your log." action={<PrimaryButton onClick={() => setEditing("new")}>Add goal</PrimaryButton>} />
      ) : (
        <ul className="flex flex-col gap-3">
          {goals.map((g) => {
            const progress = goalProgress(pp, g);
            const p = g.target ? pct(progress, g.target) : null;
            const overdue = g.status === "active" && g.deadline < t;
            return (
              <li key={g.id} className={card}>
                <div className="flex items-start justify-between gap-2">
                  <button type="button" onClick={() => setEditing(g)} className="min-w-0 text-left">
                    <p className="font-semibold break-words">{g.title}</p>
                    <p className="text-xs text-ink-900/50">
                      {g.categoryId ? catName(pp, g.categoryId) : "Any category"} · {g.period} · {dayLabel(g.start, { day: "numeric", month: "short" })} – {dayLabel(g.deadline, { day: "numeric", month: "short" })}
                    </p>
                  </button>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${g.status === "completed" ? "bg-emerald-100 text-emerald-800" : overdue ? "bg-orange-100 text-orange-800" : g.status === "dropped" ? "bg-ink-900/5 text-ink-900/50" : "bg-paper-warm"}`}>
                    {g.status === "completed" ? `Done ${g.completedOn ? dayLabel(g.completedOn, { day: "numeric", month: "short" }) : ""}` : overdue ? "Overdue" : g.status === "dropped" ? "Dropped" : p !== null && p >= 100 ? "Target reached" : "Active"}
                  </span>
                </div>
                {g.target !== null && (
                  <div className="mt-3">
                    <Progress value={p} label={`${g.title} progress`} />
                    <p className="mt-1 text-xs text-ink-900/55">{progress} / {g.target} {g.metric === "hours" ? "hours" : ""} · {p}%{g.metric ? " · auto from log" : " · manual"}</p>
                  </div>
                )}
                {g.status === "active" && (
                  <div className="mt-3 flex gap-2">
                    {!g.metric && g.target !== null && (
                      <button type="button" onClick={() => saveGoal({ ...g, manualProgress: g.manualProgress + 1 })} className="rounded-lg bg-paper-warm px-3 py-1.5 text-xs font-semibold">+1 progress</button>
                    )}
                    <button type="button" onClick={() => saveGoal({ ...g, status: "completed", completedOn: t })} className="rounded-lg bg-ink-900 px-3 py-1.5 text-xs font-semibold text-white">Mark complete</button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <Sheet open={!!editing} title={editing === "new" ? "New goal" : "Edit goal"} onClose={() => setEditing(null)}>
        {editing && <GoalForm pp={pp} goal={editing === "new" ? undefined : editing} onDone={() => setEditing(null)} />}
      </Sheet>
    </div>
  );
}

const periodDates = (period: Goal["period"], day: string) =>
  period === "weekly" ? { start: weekStart(day), deadline: addDays(weekStart(day), 6) } : period === "monthly" ? { start: `${monthOf(day)}-01`, deadline: monthDays(monthOf(day)).at(-1)! } : { start: day, deadline: addDays(day, 30) };

function GoalForm({ pp, goal, onDone }: { pp: PP; goal?: Goal; onDone: () => void }) {
  const [g, setG] = useState<Goal>(
    () => goal ?? { id: crypto.randomUUID(), title: "", description: "", categoryId: "", period: "monthly", ...periodDates("monthly", today()), target: null, metric: "", manualProgress: 0, status: "active", completedOn: null }
  );
  const [error, setError] = useState("");
  const set = (patch: Partial<Goal>) => setG((x) => ({ ...x, ...patch }));
  const metrics = pp.categories.find((c) => c.id === g.categoryId)?.metrics ?? [];

  const save = () => {
    if (!g.title.trim()) return setError("Give the goal a title.");
    if (!g.start || !g.deadline || g.deadline < g.start) return setError("The deadline must be on or after the start date.");
    if (g.target !== null && !(g.target > 0)) return setError("Target must be a positive number, or leave it empty.");
    if (g.metric && g.target === null) return setError("A goal tracked from the log needs a target value.");
    const completedOn = g.status === "completed" ? g.completedOn ?? today() : null;
    saveGoal({ ...g, title: g.title.trim(), description: g.description.trim(), completedOn });
    onDone();
  };

  return (
    <form onSubmit={(e) => (e.preventDefault(), save())} className="flex flex-col gap-3" noValidate>
      <label className="text-sm font-semibold">Goal<input autoFocus value={g.title} onChange={(e) => set({ title: e.target.value })} maxLength={120} placeholder="Solve 30 DSA problems this month" className={`${input} mt-1`} /></label>
      <label className="text-sm font-semibold">Description<textarea value={g.description} onChange={(e) => set({ description: e.target.value })} rows={2} maxLength={1000} className={`${input} mt-1 resize-none`} /></label>
      <div className="grid grid-cols-2 gap-2">
        <label className="text-sm font-semibold">
          Type
          <select value={g.period} onChange={(e) => { const period = e.target.value as Goal["period"]; set({ period, ...periodDates(period, today()) }); }} className={`${input} mt-1`}>
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
            <option value="milestone">Milestone</option>
          </select>
        </label>
        <label className="text-sm font-semibold">
          Category
          <select value={g.categoryId} onChange={(e) => set({ categoryId: e.target.value, metric: g.metric === "hours" ? "hours" : "" })} className={`${input} mt-1`}>
            <option value="">Any</option>
            {activeCategories(pp).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <label className="text-sm font-semibold">Start<input type="date" value={g.start} onChange={(e) => set({ start: e.target.value })} className={`${input} mt-1`} /></label>
        <label className="text-sm font-semibold">Deadline<input type="date" value={g.deadline} onChange={(e) => set({ deadline: e.target.value })} className={`${input} mt-1`} /></label>
        <label className="text-sm font-semibold">
          Track progress
          <select value={g.metric} onChange={(e) => set({ metric: e.target.value })} className={`${input} mt-1`}>
            <option value="">Manually</option>
            <option value="hours">Hours logged</option>
            {metrics.map((m) => <option key={m.key} value={m.key}>{m.label}</option>)}
          </select>
        </label>
        <label className="text-sm font-semibold">Target value<input type="number" min={0} value={g.target ?? ""} onChange={(e) => set({ target: e.target.value === "" ? null : Number(e.target.value) })} placeholder="optional" className={`${input} mt-1`} /></label>
        {!g.metric && g.target !== null && (
          <label className="text-sm font-semibold">Current progress<input type="number" min={0} value={g.manualProgress} onChange={(e) => set({ manualProgress: Math.max(0, Number(e.target.value) || 0) })} className={`${input} mt-1`} /></label>
        )}
        <label className="text-sm font-semibold">
          Status
          <select value={g.status} onChange={(e) => set({ status: e.target.value as Goal["status"] })} className={`${input} mt-1`}>
            <option value="active">Active</option>
            <option value="completed">Completed</option>
            <option value="dropped">Dropped</option>
          </select>
        </label>
      </div>
      {g.metric && <p className="text-xs text-ink-900/50">Progress updates automatically from entries {g.categoryId ? `in ${catName(pp, g.categoryId)} ` : ""}dated within the goal&apos;s start and deadline.</p>}
      {error && <p role="alert" className="rounded-xl bg-orange-100 px-3 py-2 text-sm text-orange-800">{error}</p>}
      <button type="submit" className="w-full rounded-xl bg-ink-900 py-3 font-semibold text-white">Save goal</button>
      {goal && (
        <button type="button" onClick={() => confirm(`Delete goal "${goal.title}"?`) && (removeGoal(goal.id), onDone())} className="text-sm font-semibold text-orange-700">Delete goal</button>
      )}
    </form>
  );
}
