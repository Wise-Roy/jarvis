export type Priority = "low" | "med" | "high";

const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
const FILLER = /\b(?:hey jarvis|um+|uh+|like|so)\b,?/gi;
const LEAD = /^\s*(?:remind me to|i need to|i have to|add)\s+/i;
const HIGH = /\b(?:urgent(?:ly)?|asap|critical)\b/i;
const LOW = /\b(?:whenever|no rush|someday)\b/i;
const DUE = /\b(?:(?:on|by|due)\s+)?(today|tomorrow|next week|sunday|monday|tuesday|wednesday|thursday|friday|saturday|fri)\b/i;

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

// Local, rule-based "AI" cleanup: strips filler, pulls out priority + due date, tidies the sentence.
export function cleanup(raw: string): { text: string; priority: Priority; due?: string } {
  let s = raw.replace(FILLER, " ");
  const priority: Priority = HIGH.test(s) ? "high" : LOW.test(s) ? "low" : "med";
  s = s.replace(HIGH, " ").replace(LOW, " ");

  let due: string | undefined;
  const m = s.match(DUE);
  if (m) {
    const w = m[1].toLowerCase();
    due = w === "fri" ? "Fri" : DAYS.includes(w) ? cap(w.slice(0, 3)) : cap(w);
    s = s.replace(DUE, " ");
  }

  s = s
    .replace(/\b(\w+)(?:\s+\1\b)+/gi, "$1")
    .replace(LEAD, "")
    .replace(/\s+([,.!?])/g, "$1")
    .replace(/\s+/g, " ")
    .replace(/^[\s,.]+|[\s,]+$/g, "");

  return { text: cap(s || raw.trim()), priority, due };
}
