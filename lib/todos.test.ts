// Run: npx tsx --test lib/todos.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { checkPassword, hashPassword, signToken, verifyToken } from "./auth";
import { addAnswer, addQuestion } from "./clarity";
import { startSync, stopSync } from "./sync";
import { addTodo, setTodos } from "./todos";

const mem = new Map<string, string>();
globalThis.localStorage = {
  getItem: (k: string) => mem.get(k) ?? null,
  setItem: (k: string, v: string) => void mem.set(k, v),
  removeItem: (k: string) => void mem.delete(k),
} as Storage;
process.env.JWT_SECRET = "test-secret-test-secret-test-secret!";

// Fake /api/lists/<list>: rows by "<list>:<token>", `offline` makes fetch fail, `expired` answers 401.
const rows = new Map<string, unknown[]>();
let offline = false;
let expired = false;
globalThis.fetch = (async (url: string, init?: RequestInit) => {
  if (offline) throw new TypeError("offline");
  if (expired) return new Response("{}", { status: 401 });
  const token = `${url.split("/").pop()}:${(init?.headers as Record<string, string>).Authorization.slice(7)}`;
  if (init?.method === "PUT") rows.set(token, JSON.parse(init.body as string).items);
  return Response.json({ items: rows.get(token) ?? null });
}) as typeof fetch;

const as = (id: string) => ({ token: id, user: { id, username: id, name: id, email: "", phone: "" } });
const a = as("a");
const cache = () => JSON.parse(mem.get("jarvis-todos") ?? "[]") as { text: string }[];
const settle = () => new Promise((r) => setTimeout(r, 600));

test("password hashes verify only the right password", async () => {
  const stored = await hashPassword("hunter22");
  assert.equal(await checkPassword("hunter22", stored), true);
  assert.equal(await checkPassword("hunter23", stored), false);
});

test("tokens carry the user id and reject tampering", () => {
  const token = signToken("user-1");
  assert.equal(verifyToken(token), "user-1");
  const [h, , s] = token.split(".");
  const forged = Buffer.from(JSON.stringify({ sub: "user-2", exp: 9e9 })).toString("base64url");
  assert.equal(verifyToken(`${h}.${forged}.${s}`), null);
  assert.equal(verifyToken(`${h}.${forged}.`), null);
  assert.equal(verifyToken("garbage"), null);
});

test("loads the user's own list", async () => {
  rows.set("todos:a", [{ id: "1", text: "A task" }]);
  await startSync(a);
  assert.deepEqual(cache().map((t) => t.text), ["A task"]);
});

test("edits are pushed to the signed-in user's row", async () => {
  addTodo("buy milk");
  await settle();
  assert.equal(rows.get("todos:a")!.length, 2);
});

test("another user never sees the cached list, even offline", async () => {
  offline = true;
  await startSync(as("b"));
  assert.deepEqual(cache(), []);
  offline = false;
});

test("offline edits survive the next launch instead of being replaced by the server copy", async () => {
  await startSync(a);
  offline = true;
  setTodos(() => [{ id: "9", raw: "x", text: "offline edit", priority: "med", done: false }]);
  await settle();
  offline = false;
  await startSync(a);
  assert.deepEqual((rows.get("todos:a") as { text: string }[]).map((t) => t.text), ["offline edit"]);
});

test("an expired token logs out", async () => {
  mem.set("jarvis-session", JSON.stringify(a));
  expired = true;
  await startSync(a);
  expired = false;
  assert.equal(mem.get("jarvis-session"), "null");
});

test("clarity questions and answers sync to their own list", async () => {
  await startSync(a);
  const q = addQuestion("Should I move cities? ");
  addAnswer(q.id, "Pros: closer to family");
  addAnswer(q.id, "Cons: rent");
  await settle();
  const [saved] = rows.get("clarity:a") as { text: string; answers: { text: string }[] }[];
  assert.equal(saved.text, "Should I move cities?");
  assert.deepEqual(saved.answers.map((x) => x.text), ["Cons: rent", "Pros: closer to family"]);
  assert.deepEqual((rows.get("todos:a") as { text: string }[]).map((t) => t.text), ["offline edit"]);
});

test("logout saves pending edits and wipes the cache", async () => {
  await startSync(a);
  addTodo("last one");
  assert.equal(await stopSync(), true);
  assert.equal(rows.get("todos:a")!.length, 2);
  assert.deepEqual(cache(), []);
  assert.equal(mem.get("jarvis-clarity"), "[]");
});
