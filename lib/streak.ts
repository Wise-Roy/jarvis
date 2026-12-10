// Streak days are local calendar dates ("YYYY-MM-DD"): a note done at 00:15 counts for the day on the user's clock.
export const localDay = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

// Date-only math in UTC, so daylight-saving shifts never skip or repeat a day.
export const addDays = (day: string, n: number) => {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
};

// `days`: the dates on which a note was completed (repeats allowed). Done today or yesterday keeps the streak alive.
export function streak(days: string[], today: string) {
  const done = new Set(days);
  const sorted = [...done].sort();
  let longest = 0;
  let run = 0;
  sorted.forEach((d, i) => {
    run = i > 0 && addDays(sorted[i - 1], 1) === d ? run + 1 : 1;
    longest = Math.max(longest, run);
  });
  let current = 0;
  for (let d = done.has(today) ? today : addDays(today, -1); done.has(d); d = addDays(d, -1)) current++;
  const week = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6)).map((day) => ({ day, done: done.has(day) }));
  return { current, longest, lastCompletedDate: sorted.at(-1) ?? null, doneToday: done.has(today), week };
}
