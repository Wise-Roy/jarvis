// Run: npx tsx --test lib/cleanup.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanup } from "./cleanup";

test("urgent Friday task", () => {
  assert.deepEqual(cleanup("remind me to ship the API Friday urgent"), { text: "Ship the API", priority: "high", due: "Fri" });
});

test("filler, repeats, low priority, tomorrow", () => {
  assert.deepEqual(cleanup("um hey jarvis call call mom tomorrow no rush"), { text: "Call mom", priority: "low", due: "Tomorrow" });
});

test("plain task keeps med priority and no due date", () => {
  assert.deepEqual(cleanup("uh water the plants"), { text: "Water the plants", priority: "med", due: undefined });
});

test("only filler falls back to raw text", () => {
  assert.equal(cleanup("um").text, "Um");
});
