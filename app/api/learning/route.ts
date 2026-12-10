import { isAdmin, userIdFrom } from "@/lib/auth";
import { db } from "@/lib/supabase";

// Learning modules and their day-wise sub-modules: shared by every user, edited only by the admin (OUTREACH_USER_ID).
// Deletes only archive a row, so notes written for a removed day are hidden, never lost.
const TABLES = { module: "learning_modules", subModule: "learning_submodules" } as const;
type Kind = keyof typeof TABLES;

const fail = (error: string, status: number) => Response.json({ error }, { status });
const saved = (error: unknown) => (error ? fail("Couldn't save. Try again.", 500) : Response.json({ ok: true }));
const name = (v: unknown) => (typeof v === "string" && v.trim() && v.trim().length <= 120 ? v.trim() : null);
const dayNumber = (v: unknown) => (typeof v === "number" && Number.isInteger(v) && v >= 1 && v <= 366 ? v : null);

export async function GET(request: Request) {
  const userId = userIdFrom(request);
  if (!userId) return fail("Please log in again.", 401);
  const sb = db();
  const [mods, subs] = await Promise.all([
    sb.from(TABLES.module).select("id, name").is("archived_at", null).order("position").order("created_at"),
    sb.from(TABLES.subModule).select("id, module_id, title, day_number").is("archived_at", null).order("position").order("day_number"),
  ]);
  if (mods.error || subs.error) return fail("Couldn't load modules.", 500);
  const modules = mods.data.map((m) => ({
    id: m.id,
    name: m.name,
    subModules: subs.data.filter((s) => s.module_id === m.id).map((s) => ({ id: s.id, title: s.title, dayNumber: s.day_number })),
  }));
  if (!isAdmin(userId)) return Response.json({ admin: false, modules });

  // Admins see how many notes each day has, to warn before deleting it.
  // shortcut: reads every user's notes row; fine for a few users, move notes to one row each past that.
  const { data: rows, error } = await sb.from("learning").select("items");
  if (error) return fail("Couldn't load modules.", 500);
  const noteCounts: Record<string, number> = {};
  for (const { items } of rows) for (const n of items as { subModuleId: string }[]) noteCounts[n.subModuleId] = (noteCounts[n.subModuleId] ?? 0) + 1;
  return Response.json({ admin: true, modules, noteCounts });
}

// Every write needs a signed-in admin, checked here and not only by hiding the admin screen.
const adminBody = async (request: Request) => {
  const userId = userIdFrom(request);
  if (!userId) return fail("Please log in again.", 401);
  if (!isAdmin(userId)) return fail("Only admins can edit modules.", 403);
  const body = await request.json().catch(() => null);
  const kind = body?.kind;
  if (kind !== "module" && kind !== "subModule") return fail("Bad request.", 400);
  return { body, kind: kind as Kind, table: TABLES[kind as Kind] };
};

// Add a module ({ name }) or a sub-module ({ moduleId, title, dayNumber }) at the end of its list.
export async function POST(request: Request) {
  const req = await adminBody(request);
  if (req instanceof Response) return req;
  const { body, kind, table } = req;
  const title = name(kind === "module" ? body.name : body.title);
  const day = dayNumber(body.dayNumber);
  if (!title || (kind === "subModule" && (!day || typeof body.moduleId !== "string"))) return fail("Give it a name, and a day number from 1 to 366.", 400);
  const sb = db();
  const siblings = kind === "module" ? sb.from(table).select("position") : sb.from(table).select("position").eq("module_id", body.moduleId);
  const { data: last } = await siblings.order("position", { ascending: false }).limit(1).maybeSingle();
  const position = (last?.position ?? -1) + 1;
  const { error } = await sb.from(table).insert(kind === "module" ? { name: title, position } : { module_id: body.moduleId, title, day_number: day, position });
  return saved(error);
}

// Rename a module ({ id, name }) or edit a sub-module ({ id, title, dayNumber }).
export async function PATCH(request: Request) {
  const req = await adminBody(request);
  if (req instanceof Response) return req;
  const { body, kind, table } = req;
  const title = name(kind === "module" ? body.name : body.title);
  const day = dayNumber(body.dayNumber);
  if (typeof body.id !== "string" || !title || (kind === "subModule" && !day)) return fail("Give it a name, and a day number from 1 to 366.", 400);
  const { error } = await db().from(table).update(kind === "module" ? { name: title } : { title, day_number: day }).eq("id", body.id);
  return saved(error);
}

// Reorder: { ids } in their new order.
export async function PUT(request: Request) {
  const req = await adminBody(request);
  if (req instanceof Response) return req;
  const { body, table } = req;
  const ids: unknown = body.ids;
  if (!Array.isArray(ids) || ids.length > 500 || !ids.every((id) => typeof id === "string")) return fail("Bad order.", 400);
  const sb = db();
  const results = await Promise.all(ids.map((id, position) => sb.from(table).update({ position }).eq("id", id)));
  return saved(results.find((r) => r.error)?.error);
}

// Delete ({ id }) archives the row: learners stop seeing it, their notes stay.
export async function DELETE(request: Request) {
  const req = await adminBody(request);
  if (req instanceof Response) return req;
  const { body, table } = req;
  if (typeof body.id !== "string") return fail("Bad request.", 400);
  const { error } = await db().from(table).update({ archived_at: new Date().toISOString() }).eq("id", body.id);
  return saved(error);
}
