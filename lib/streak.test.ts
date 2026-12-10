// Run: npx tsx --test lib/streak.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { addDays, localDay, streak } from "./streak";

const TODAY = "2026-12-10";

test("first-ever note", () => {
  assert.deepEqual({ ...streak([], TODAY), week: undefined }, { current: 0, longest: 0, lastCompletedDate: null, doneToday: false, week: undefined });
  const s = streak([TODAY], TODAY);
  assert.equal(s.current, 1);
  assert.equal(s.longest, 1);
  assert.equal(s.doneToday, true);
});

test("several notes on the same day count once", () => {
  const s = streak(["2026-12-09", TODAY, TODAY, TODAY], TODAY);
  assert.equal(s.current, 2);
  assert.equal(s.longest, 2);
});

test("done yesterday but not yet today keeps the streak alive", () => {
  const s = streak(["2026-12-08", "2026-12-09"], TODAY);
  assert.equal(s.current, 2);
  assert.equal(s.doneToday, false);
});

test("a missed day resets the current streak but keeps the longest", () => {
  const s = streak(["2026-12-05", "2026-12-06", "2026-12-07", "2026-12-08"], TODAY);
  assert.equal(s.current, 0);
  assert.equal(s.longest, 4);
  assert.equal(s.lastCompletedDate, "2026-12-08");
  assert.equal(streak(["2026-12-01", "2026-12-02", "2026-12-04", TODAY], TODAY).current, 1);
});

test("last 7 days, oldest first", () => {
  const { week } = streak(["2026-12-04", "2026-12-09"], TODAY);
  assert.deepEqual(week.map((d) => d.day), ["2026-12-04", "2026-12-05", "2026-12-06", "2026-12-07", "2026-12-08", "2026-12-09", TODAY]);
  assert.deepEqual(week.map((d) => d.done), [true, false, false, false, false, true, false]);
});

test("timezone boundary: the local date counts, not UTC", () => {
  const tz = process.env.TZ;
  process.env.TZ = "Asia/Kolkata";
  // 18:45 UTC on the 9th is 00:15 on the 10th in India.
  assert.equal(localDay(new Date("2026-12-09T18:45:00Z")), TODAY);
  assert.equal(localDay(new Date("2026-12-09T18:15:00Z")), "2026-12-09");
  process.env.TZ = "America/Los_Angeles";
  // 05:00 UTC on the 10th is still 21:00 on the 9th in Los Angeles.
  assert.equal(localDay(new Date("2026-12-10T05:00:00Z")), "2026-12-09");
  process.env.TZ = tz;
});

test("day math across daylight saving and month/year ends", () => {
  const tz = process.env.TZ;
  process.env.TZ = "America/New_York";
  assert.equal(addDays("2026-03-08", 1), "2026-03-09");
  assert.equal(addDays("2026-11-01", -1), "2026-10-31");
  process.env.TZ = tz;
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(streak(["2026-12-31", "2027-01-01"], "2027-01-01").current, 2);
});
