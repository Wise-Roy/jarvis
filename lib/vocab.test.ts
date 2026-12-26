// Run: npx tsx --test lib/vocab.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import type { Word } from "./learning";
import { streak } from "./streak";
import { applyWord, learnedCount, vocabDays, type WordProgress } from "./vocab";

const word = (id: string, dayNumber: number): Word => ({ id, dayNumber, word: id, partOfSpeech: "verb", pronunciation: "X", meaning: "m", examples: ["a", "b", "c"] });
const WORDS = [word("a1", 1), word("a2", 1), word("b1", 2), word("b2", 2), word("c1", 3), word("c2", 3)];
const day = (n: number) => WORDS.filter((w) => w.dayNumber === n);
const states = (ps: WordProgress[], today: string) => vocabDays(WORDS, ps, today).map((d) => d.state);

// Learns both words of a day and writes both sentences, on `on`.
const finish = (ps: WordProgress[], n: number, on: string) =>
  day(n).reduce((acc, w) => applyWord(applyWord(acc, w.id, { learned: true }, day(n), on), w.id, { sentence: `I ${w.word}.` }, day(n), on), ps);

test("only day 1 is open at the start", () => {
  assert.deepEqual(states([], "2026-12-26"), ["current", "locked", "locked"]);
});

test("a day needs both words learned and both sentences written", () => {
  let ps = applyWord([], "a1", { learned: true }, day(1), "2026-12-26");
  ps = applyWord(ps, "a2", { learned: true }, day(1), "2026-12-26");
  ps = applyWord(ps, "a1", { sentence: "One." }, day(1), "2026-12-26");
  assert.equal(vocabDays(WORDS, ps, "2026-12-26")[0].state, "current");
  ps = applyWord(ps, "a2", { sentence: "   " }, day(1), "2026-12-26");
  assert.equal(vocabDays(WORDS, ps, "2026-12-26")[0].state, "current", "blank sentence doesn't count");
  ps = applyWord(ps, "a2", { sentence: "Two." }, day(1), "2026-12-26");
  assert.equal(vocabDays(WORDS, ps, "2026-12-26")[0].completedOn, "2026-12-26");
  assert.equal(learnedCount(WORDS, ps), 2);
});

test("at most one new day per calendar day", () => {
  const ps = finish([], 1, "2026-12-26");
  assert.deepEqual(states(ps, "2026-12-26"), ["completed", "locked", "locked"]);
  assert.deepEqual(states(ps, "2026-12-27"), ["completed", "current", "locked"]);
});

test("missed days don't skip words", () => {
  const ps = finish([], 1, "2026-12-01");
  assert.deepEqual(states(ps, "2026-12-26"), ["completed", "current", "locked"]);
});

test("redoing a completed day keeps its first completion date", () => {
  let ps = finish([], 1, "2026-12-25");
  ps = applyWord(ps, "a1", { learned: false }, day(1), "2026-12-26");
  ps = applyWord(ps, "a1", { learned: true }, day(1), "2026-12-26");
  assert.equal(vocabDays(WORDS, ps, "2026-12-26")[0].completedOn, "2026-12-25");
  assert.equal(states(ps, "2026-12-26")[1], "current");
});

test("vocab and a note on the same day count once toward the streak", () => {
  const ps = finish([], 1, "2026-12-26");
  const dates = [...ps.flatMap((p) => (p.completedOn ? [p.completedOn] : [])), "2026-12-26", "2026-12-25"];
  assert.equal(streak(dates, "2026-12-26").current, 2);
});

test("seed has all 60 words, 2 per day for 30 days, 3 examples each", () => {
  const rows = readFileSync(new URL("../supabase/seed-vocab.sql", import.meta.url), "utf8").match(/^ {2}\((\d+), \d, '.*array\[.*\]\)/gm) ?? [];
  assert.equal(rows.length, 60);
  for (let d = 1; d <= 30; d++) assert.equal(rows.filter((r) => r.startsWith(`  (${d}, `)).length, 2, `day ${d}`);
  assert.ok(rows.every((r) => (r.match(/array\[(.*)\]/)?.[1].match(/', '/g) ?? []).length === 2));
});
