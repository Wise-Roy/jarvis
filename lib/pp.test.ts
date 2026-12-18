// Run: npx tsx --test lib/pp.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_PP, dayScore, goalProgress, monthTarget, targetFor, weekStart, weekTarget, type Activity, type PP } from "./pp";

const act = (date: string, minutes: number, extra: Partial<Activity> = {}): Activity => ({
  id: `${date}-${minutes}-${Math.random()}`,
  date,
  categoryId: "dsa",
  title: "Practice",
  description: "",
  minutes,
  output: "Solved two",
  status: "completed",
  nextAction: "",
  notes: "",
  outcomes: {},
  createdAt: 0,
  updatedAt: 0,
  ...extra,
});
const pp = (activities: Activity[], patch: Partial<PP> = {}): PP => ({ ...DEFAULT_PP, activities, ...patch });

test("weeks start on Monday, across month and year ends", () => {
  assert.equal(weekStart("2026-12-19"), "2026-12-14"); // Saturday
  assert.equal(weekStart("2026-12-14"), "2026-12-14"); // Monday
  assert.equal(weekStart("2026-12-20"), "2026-12-14"); // Sunday
  assert.equal(weekStart("2027-01-01"), "2026-12-28");
});

test("default weekly targets add up to 23 hours", () => {
  assert.equal(weekTarget(DEFAULT_PP, "2026-12-14"), 23);
});

test("a target change applies from its week on, earlier weeks keep the old one", () => {
  const c = { ...DEFAULT_PP.categories[1], targets: [{ from: "2000-01-03", hours: 7 }, { from: "2026-12-14", hours: 10 }] };
  assert.equal(targetFor(c, "2026-12-07"), 7);
  assert.equal(targetFor(c, "2026-12-14"), 10);
  assert.equal(targetFor(c, "2026-12-21"), 10);
});

test("month target is a seventh of the weekly target per day", () => {
  assert.equal(Math.round(monthTarget(DEFAULT_PP, "2027-02") * 100) / 100, 92); // 28 days × 23/7
});

test("a day with no entries has no score, not zero", () => {
  const s = dayScore(pp([]), "2026-12-15");
  assert.equal(s.score, null);
  assert.equal(s.reason, "No activity recorded");
});

test("score: full marks need hours, results, consistency and pace", () => {
  // Every day Mon–Tue at 3h+ (weekday target 3h), all completed with output; 7-day window has 2 logged days.
  const s = dayScore(pp([act("2026-12-14", 240), act("2026-12-15", 240)]), "2026-12-15");
  // hours 1 (capped) ×30, tasks 1 ×30, consistency 2/7 ×20, pace min(1, 8h / (23×2/7)) = 1 ×20
  assert.equal(s.score, Math.round(30 + 30 + (2 / 7) * 20 + 20));
});

test("score: extra hours without results don't help", () => {
  const empty = { output: "", status: "completed" as const };
  const lots = dayScore(pp([act("2026-12-15", 600, empty)]), "2026-12-15");
  const tasks = lots.parts.find((p) => p.key === "tasks")!;
  assert.equal(tasks.value, 0);
  assert.equal(lots.parts.find((p) => p.key === "hours")!.value, 1);
});

test("score: zero productive hours logged is a real (low) score", () => {
  const s = dayScore(pp([act("2026-12-15", 0, { output: "", status: "progress" })]), "2026-12-15");
  assert.notEqual(s.score, null);
  assert.ok(s.score! < 10);
});

test("score: missing targets give insufficient data", () => {
  const s = dayScore(pp([act("2026-12-15", 60)], { settings: { ...DEFAULT_PP.settings, weekdayHours: 0 } }), "2026-12-15");
  assert.equal(s.score, null);
  assert.match(s.reason!, /Insufficient/);
});

test("goal progress sums linked outcomes inside its dates only", () => {
  const acts = [act("2026-12-01", 60, { outcomes: { solved: 3 } }), act("2026-12-10", 60, { outcomes: { solved: 4 } }), act("2026-11-30", 60, { outcomes: { solved: 9 } }), act("2026-12-02", 60, { categoryId: "jobs", outcomes: { solved: 5 } })];
  const goal = { id: "g", title: "Solve 30", description: "", categoryId: "dsa", period: "monthly" as const, start: "2026-12-01", deadline: "2026-12-31", target: 30, metric: "solved", manualProgress: 0, status: "active" as const, completedOn: null };
  assert.equal(goalProgress(pp(acts), goal), 7);
  assert.equal(goalProgress(pp(acts), { ...goal, metric: "hours" }), 2);
  assert.equal(goalProgress(pp(acts), { ...goal, metric: "", manualProgress: 12 }), 12);
});
