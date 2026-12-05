import { randomUUID, timingSafeEqual } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { cleanup } from "@/lib/cleanup";

// Inbox for tasks added from outside the app (Siri Shortcut). The app pulls them, then deletes the ids it took.
// shortcut: JSON file on local disk, works on a single always-on server only; move to a database/KV before deploying serverless (e.g. Vercel).
const FILE = path.join(process.cwd(), ".data", "inbox.json");
const MAX_ITEMS = 500;

type Item = { id: string; raw: string; at: number };

let queue: Promise<unknown> = Promise.resolve();
const locked = <T>(fn: () => Promise<T>): Promise<T> => {
  const run = queue.then(fn, fn);
  queue = run.catch(() => {});
  return run;
};

const read = async (): Promise<Item[]> => {
  try {
    return JSON.parse(await readFile(FILE, "utf8"));
  } catch {
    return [];
  }
};

const write = async (items: Item[]) => {
  await mkdir(path.dirname(FILE), { recursive: true });
  await writeFile(FILE, JSON.stringify(items));
};

// Returns an error message, or null when the request carries the right key.
const checkAuth = (request: Request) => {
  const token = process.env.JARVIS_TOKEN;
  if (!token) return "Siri sync isn't set up yet. Set JARVIS_TOKEN on the server.";
  const given = Buffer.from(request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "");
  const expected = Buffer.from(token);
  return given.length === expected.length && timingSafeEqual(given, expected) ? null : "Jarvis sync key is wrong.";
};

// Plain-text replies so the Shortcut can speak them directly.
const say = (message: string, status = 200) => new Response(message, { status, headers: { "Content-Type": "text/plain; charset=utf-8" } });

export async function POST(request: Request) {
  const authError = checkAuth(request);
  if (authError) return say(authError, 401);

  const body = await request.json().catch(() => null);
  const raw = typeof body?.text === "string" ? body.text.trim().slice(0, 500) : "";
  if (!raw) return say("I didn't hear a task.", 400);

  const added = await locked(async () => {
    const items = await read();
    if (items.length >= MAX_ITEMS) return false;
    await write([...items, { id: randomUUID(), raw, at: Date.now() }]);
    return true;
  });
  if (!added) return say("Your Jarvis inbox is full. Open the app to sync it.", 429);

  return say(`Added: ${cleanup(raw).text}`);
}

export async function GET(request: Request) {
  const authError = checkAuth(request);
  if (authError) return Response.json({ error: authError }, { status: 401 });
  return Response.json({ items: await read() });
}

export async function DELETE(request: Request) {
  const authError = checkAuth(request);
  if (authError) return Response.json({ error: authError }, { status: 401 });

  const body = await request.json().catch(() => null);
  const ids = new Set(Array.isArray(body?.ids) ? body.ids.filter((id: unknown) => typeof id === "string") : []);
  await locked(async () => {
    const items = await read();
    const kept = items.filter((i) => !ids.has(i.id));
    if (kept.length !== items.length) await write(kept);
  });
  return Response.json({ ok: true });
}
