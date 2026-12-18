import { addDays, localDay } from "./streak";
import { syncedStore } from "./sync";

// PP (Productivity Progress): categories with weekly hour targets, nightly activity logs with outcomes, goals and weekly reviews.
// Days are local calendar dates ("YYYY-MM-DD"), weeks start on Monday, months are "YYYY-MM". Every total is computed from the activities.
export type Metric = { key: string; label: string };
// targets: weekly hours, each in effect from a week start, so changing a target never rewrites past weeks.
export type Category = { id: string; name: string; description: string; targets: { from: string; hours: number }[]; metrics: Metric[]; archived?: boolean };
export type Status = "completed" | "partial" | "progress";
export type Activity = {
  id: string;
  date: string;
  categoryId: string;
  title: string;
  description: string;
  minutes: number;
  output: string;
  status: Status;
  nextAction: string;
  notes: string;
  outcomes: Record<string, number>;
  createdAt: number;
  updatedAt: number;
};
// metric: "hours", an outcome key of the goal's category, or none for manual progress.
export type Goal = {
  id: string;
  title: string;
  description: string;
  categoryId: string;
  period: "weekly" | "monthly" | "milestone";
  start: string;
  deadline: string;
  target: number | null;
  metric: string;
  manualProgress: number;
  status: "active" | "completed" | "dropped";
  completedOn: string | null;
};
export type Review = { weekStart: string; wentWell: string; improve: string; priorities: string; updatedAt: number };
export type Weights = { hours: number; tasks: number; consistency: number; goals: number };
export type Settings = { weights: Weights; weekdayHours: number; weekendHours: number };
export type PP = { categories: Category[]; activities: Activity[]; goals: Goal[]; reviews: Review[]; settings: Settings };

export const STATUS_LABEL: Record<Status, string> = { completed: "Completed", partial: "Partially completed", progress: "In progress" };

const m = (...labels: [string, string][]): Metric[] => labels.map(([key, label]) => ({ key, label }));
const cat = (id: string, name: string, description: string, hours: number, metrics: Metric[]): Category => ({ id, name, description, targets: [{ from: "2000-01-03", hours }], metrics });

export const DEFAULT_PP: PP = {
  categories: [
    cat("jobs", "Job Applications", "Job searching, resume tailoring, applications, interview preparation and networking", 5,
      m(["discovered", "Relevant jobs discovered"], ["applied", "Applications submitted"], ["tailored", "Resumes tailored"], ["recruiters", "Recruiters contacted"], ["interviews", "Interviews attended"], ["rounds", "Interview rounds cleared"], ["offers", "Offers received"])),
    cat("dsa", "DSA Skills", "Data structures, algorithms, coding problems, revision and practice", 7,
      m(["attempted", "Problems attempted"], ["solved", "Problems solved"], ["easy", "Easy solved"], ["medium", "Medium solved"], ["hard", "Hard solved"], ["topics", "Topics completed"], ["revisions", "Revision sessions"])),
    cat("finance", "Finance Skills", "Financial literacy, business, investing, finance engineering and practical learning", 3,
      m(["sessions", "Learning sessions completed"], ["topics", "Topics studied"], ["concepts", "Concepts understood"], ["exercises", "Practical exercises completed"], ["modules", "Learning modules completed"])),
    cat("freelance", "Freelancing", "Lead research, client outreach, proposals, client calls and project delivery", 5,
      m(["leads", "Potential leads researched"], ["qualified", "Qualified leads"], ["drafts", "Outreach drafts prepared"], ["sent", "Emails sent"], ["responses", "Client responses"], ["calls", "Meetings or calls"], ["won", "Projects won"], ["revenue", "Revenue generated"])),
    cat("others", "Others", "Personal development, reading, miscellaneous learning and other activities", 3, m(["tasks", "Tasks done"])),
  ],
  activities: [],
  goals: [],
  reviews: [],
  settings: { weights: { hours: 30, tasks: 30, consistency: 20, goals: 20 }, weekdayHours: 3, weekendHours: 5 },
};

const store = syncedStore<PP>("pp", DEFAULT_PP, { ...DEFAULT_PP, categories: [] });
export const usePP = store.useStore;
export const usePPSyncing = store.useDirty;

// ---- Dates ----

export const weekStart = (day: string) => addDays(day, -((new Date(`${day}T00:00Z`).getUTCDay() + 6) % 7));
export const monthOf = (day: string) => day.slice(0, 7);
export const daysInMonth = (month: string) => {
  const [y, mo] = month.split("-").map(Number);
  return new Date(Date.UTC(y, mo, 0)).getUTCDate();
};
export const monthDays = (month: string) => Array.from({ length: daysInMonth(month) }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`);
export const addMonths = (month: string, n: number) => {
  const [y, mo] = month.split("-").map(Number);
  return new Date(Date.UTC(y, mo - 1 + n, 1)).toISOString().slice(0, 7);
};
export const range = (from: string, to: string) => {
  const days: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) days.push(d);
  return days;
};
const isWeekend = (day: string) => [0, 6].includes(new Date(`${day}T00:00Z`).getUTCDay());
export const today = () => localDay();

// ---- Targets ----

export const targetFor = (c: Category, week: string) => {
  const sorted = [...c.targets].sort((a, b) => a.from.localeCompare(b.from));
  return (sorted.filter((t) => t.from <= week).at(-1) ?? sorted[0])?.hours ?? 0;
};
// A category archived later still counted for the weeks before; shortcut: archiving drops it from every week's target, add an archivedFrom date if that matters.
export const activeCategories = (pp: PP) => pp.categories.filter((c) => !c.archived);
export const weekTarget = (pp: PP, week: string) => activeCategories(pp).reduce((s, c) => s + targetFor(c, week), 0);
// A month's target: each day carries a seventh of its week's target.
export const monthTarget = (pp: PP, month: string, categoryId?: string) =>
  monthDays(month).reduce((s, d) => {
    const cats = activeCategories(pp).filter((c) => !categoryId || c.id === categoryId);
    return s + cats.reduce((t, c) => t + targetFor(c, weekStart(d)), 0) / 7;
  }, 0);

// ---- Totals (all from activities) ----

export const hours = (acts: Activity[]) => acts.reduce((s, a) => s + a.minutes, 0) / 60;
export const between = (acts: Activity[], from: string, to: string) => acts.filter((a) => a.date >= from && a.date <= to);
export const inMonth = (acts: Activity[], month: string) => acts.filter((a) => monthOf(a.date) === month);
export const ofCategory = (acts: Activity[], categoryId: string) => acts.filter((a) => a.categoryId === categoryId);
export const activeDays = (acts: Activity[]) => new Set(acts.map((a) => a.date)).size;
export const completedCount = (acts: Activity[]) => acts.filter((a) => a.status === "completed").length;
export const outcomeTotals = (acts: Activity[]) => {
  const totals: Record<string, number> = {};
  for (const a of acts) for (const [k, v] of Object.entries(a.outcomes)) totals[k] = (totals[k] ?? 0) + v;
  return totals;
};
export const pct = (value: number, target: number) => (target > 0 ? Math.round((value / target) * 100) : null);
export const fmtHours = (h: number) => {
  const mins = Math.round(h * 60);
  return mins < 60 ? `${mins}m` : `${Math.floor(mins / 60)}h${mins % 60 ? ` ${mins % 60}m` : ""}`;
};

// ---- Daily productivity score ----

export type ScorePart = { key: keyof Weights; label: string; weight: number; value: number | null; explain: string };
export type Score = { score: number | null; reason?: string; parts: ScorePart[] };
const STATUS_VALUE: Record<Status, number> = { completed: 1, partial: 0.5, progress: 0.25 };
// A day's available time, so a weekday and a weekend day are judged against their own targets.
export const dayTarget = (s: Settings, day: string) => (isWeekend(day) ? s.weekendHours : s.weekdayHours);

// Out of 100. A day with no entries has no score ("no activity recorded" is not zero productivity).
// Hours are capped at the day's target and an entry with no output or outcome earns no task credit, so logging more time alone can't raise it.
export function dayScore(pp: PP, day: string): Score {
  const acts = pp.activities.filter((a) => a.date === day);
  const w = pp.settings.weights;
  const target = dayTarget(pp.settings, day);
  const h = hours(acts);
  const withResult = (a: Activity) => !!a.output.trim() || Object.values(a.outcomes).some((v) => v > 0);
  const taskValue = acts.length ? acts.reduce((s, a) => s + (withResult(a) ? STATUS_VALUE[a.status] : 0), 0) / acts.length : 0;
  const window = range(addDays(day, -6), day);
  const logged = new Set(between(pp.activities, window[0], day).map((a) => a.date)).size;
  const week = weekStart(day);
  const elapsed = range(week, day).length;
  const pace = (weekTarget(pp, week) * elapsed) / 7;
  const weekHours = hours(between(pp.activities, week, day));
  const parts: ScorePart[] = [
    { key: "hours", label: "Hours vs daily target", weight: w.hours, value: target > 0 ? Math.min(1, h / target) : null, explain: `${fmtHours(h)} of ${fmtHours(target)} available (capped at 100%)` },
    { key: "tasks", label: "Tasks & outcomes", weight: w.tasks, value: taskValue, explain: `Completed = 1, partial = ½, in progress = ¼; entries with no output or outcome count 0` },
    { key: "consistency", label: "Consistency", weight: w.consistency, value: logged / 7, explain: `${logged} of the last 7 days logged` },
    { key: "goals", label: "Weekly target pace", weight: w.goals, value: pace > 0 ? Math.min(1, weekHours / pace) : null, explain: `${fmtHours(weekHours)} this week vs ${fmtHours(pace)} expected by this day` },
  ];
  if (!acts.length) return { score: null, reason: "No activity recorded", parts };
  const totalWeight = parts.reduce((s, p) => s + p.weight, 0);
  if (!totalWeight || parts.some((p) => p.value === null && p.weight > 0)) return { score: null, reason: "Insufficient data: set a daily time and weekly targets", parts };
  return { score: Math.round(parts.reduce((s, p) => s + (p.value ?? 0) * p.weight, 0) / totalWeight * 100), parts };
}

export const avgScore = (pp: PP, days: string[]) => {
  const scores = days.map((d) => dayScore(pp, d).score).filter((s): s is number => s !== null);
  return scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null;
};

// ---- Goals ----

export function goalProgress(pp: PP, g: Goal) {
  if (!g.metric) return g.manualProgress;
  const acts = between(g.categoryId ? ofCategory(pp.activities, g.categoryId) : pp.activities, g.start, g.deadline);
  return g.metric === "hours" ? Math.round(hours(acts) * 10) / 10 : outcomeTotals(acts)[g.metric] ?? 0;
}

// ---- Writes ----

const set = store.set;
const now = () => Date.now();

export type ActivityInput = Omit<Activity, "id" | "createdAt" | "updatedAt">;
export const saveActivity = (input: ActivityInput, id?: string) =>
  set((pp) => ({
    ...pp,
    activities: id
      ? pp.activities.map((a) => (a.id === id ? { ...a, ...input, updatedAt: now() } : a))
      : [...pp.activities, { ...input, id: crypto.randomUUID(), createdAt: now(), updatedAt: now() }],
  }));
export const removeActivity = (id: string) => set((pp) => ({ ...pp, activities: pp.activities.filter((a) => a.id !== id) }));

// A target change applies from this week on; earlier weeks keep the target they had.
export const saveCategory = (c: Omit<Category, "targets"> & { hours: number }) =>
  set((pp) => {
    const from = weekStart(today());
    const existing = pp.categories.find((x) => x.id === c.id);
    const { hours: h, ...rest } = c;
    const targets = existing ? (targetFor(existing, from) === h ? existing.targets : [...existing.targets.filter((t) => t.from !== from), { from, hours: h }]) : [{ from: "2000-01-03", hours: h }];
    const next = { ...rest, targets };
    return { ...pp, categories: existing ? pp.categories.map((x) => (x.id === c.id ? next : x)) : [...pp.categories, next] };
  });

export const saveGoal = (g: Goal) => set((pp) => ({ ...pp, goals: pp.goals.some((x) => x.id === g.id) ? pp.goals.map((x) => (x.id === g.id ? g : x)) : [...pp.goals, g] }));
export const removeGoal = (id: string) => set((pp) => ({ ...pp, goals: pp.goals.filter((g) => g.id !== id) }));

export const saveReview = (r: Omit<Review, "updatedAt">) =>
  set((pp) => ({ ...pp, reviews: [...pp.reviews.filter((x) => x.weekStart !== r.weekStart), { ...r, updatedAt: now() }] }));

export const saveSettings = (s: Settings) => set((pp) => ({ ...pp, settings: s }));
