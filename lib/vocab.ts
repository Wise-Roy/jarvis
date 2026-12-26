import type { Word } from "./learning";
import { localDay } from "./streak";
import { syncedStore } from "./sync";

// Vocabulary progress: one item per word the user touched. completedOn is stamped on every word of a day
// the first time that day is complete (all learned, all sentences written); it feeds the streak and unlocking.
export type WordProgress = { wordId: string; sentence: string; learned: boolean; completedOn?: string; updatedAt: number };
export type DayState = "completed" | "current" | "locked";
export type VocabDay = { dayNumber: number; words: Word[]; state: DayState; completedOn?: string };

const progress = syncedStore<WordProgress[]>("vocab", [], []);
export const useVocab = progress.useStore;
export const useVocabSyncing = progress.useDirty;

const find = (ps: WordProgress[], wordId: string) => ps.find((p) => p.wordId === wordId);
const wordDone = (p?: WordProgress) => !!p?.learned && !!p.sentence.trim();

// The date a day was completed, or undefined while any of its words is unfinished.
export const dayCompletedOn = (words: Word[], ps: WordProgress[]) => {
  const items = words.map((w) => find(ps, w.id));
  if (!words.length || !items.every(wordDone)) return undefined;
  return items.map((p) => p?.completedOn).sort().at(-1);
};

// Day 1 is open from the start; each next day opens only once the one before it was completed on an earlier date,
// so at most one new day unlocks per calendar day, and missed days simply wait.
export function vocabDays(words: Word[], ps: WordProgress[], today: string): VocabDay[] {
  const numbers = [...new Set(words.map((w) => w.dayNumber))].sort((a, b) => a - b);
  let blocked = false;
  let prev: string | undefined;
  return numbers.map((dayNumber, i) => {
    const dayWords = words.filter((w) => w.dayNumber === dayNumber);
    const completedOn = dayCompletedOn(dayWords, ps);
    const state: DayState = completedOn ? "completed" : !blocked && (i === 0 || (!!prev && prev < today)) ? "current" : "locked";
    if (!completedOn) blocked = true;
    prev = completedOn;
    return { dayNumber, words: dayWords, state, completedOn };
  });
}

// Pure update: applies the change, then stamps today on the day's words if this completes the day.
export function applyWord(ps: WordProgress[], wordId: string, patch: Partial<Pick<WordProgress, "sentence" | "learned">>, dayWords: Word[], today: string, now = Date.now()) {
  const next = find(ps, wordId)
    ? ps.map((p) => (p.wordId === wordId ? { ...p, ...patch, updatedAt: now } : p))
    : [...ps, { wordId, sentence: "", learned: false, ...patch, updatedAt: now }];
  const complete = dayWords.length > 0 && dayWords.every((w) => wordDone(find(next, w.id)));
  if (!complete) return next;
  const ids = new Set(dayWords.map((w) => w.id));
  return next.map((p) => (ids.has(p.wordId) && !p.completedOn ? { ...p, completedOn: today } : p));
}

export const saveWord = (wordId: string, patch: Partial<Pick<WordProgress, "sentence" | "learned">>, dayWords: Word[]) =>
  progress.set((ps) => applyWord(ps, wordId, patch, dayWords, localDay()));

export const learnedCount = (words: Word[], ps: WordProgress[]) => words.filter((w) => find(ps, w.id)?.learned).length;
export const progressFor = find;
