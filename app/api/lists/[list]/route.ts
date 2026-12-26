import { userIdFrom } from "@/lib/auth";
import { db } from "@/lib/supabase";

// The signed-in user's whole list (todos, clarity, outreach, learning, pp or vocab), one row per user in the table of the same name.
// The user id comes only from the verified JWT.
const LISTS = new Set(["todos", "clarity", "outreach", "learning", "pp", "vocab"]);
const MAX_ITEMS = 1000;
const MAX_BYTES = 2_000_000;

// pp is one object of record arrays (categories, activities, goals, reviews) plus settings; every other list is an array.
const valid = (list: string, items: unknown) => {
  if (list !== "pp") return Array.isArray(items) && items.length <= MAX_ITEMS;
  const pp = items as Record<string, unknown> | null;
  return !!pp && typeof pp === "object" && ["categories", "activities", "goals", "reviews"].every((k) => Array.isArray(pp[k])) && typeof pp.settings === "object" && JSON.stringify(pp).length <= MAX_BYTES;
};

const resolve = async (request: Request, ctx: RouteContext<"/api/lists/[list]">) => {
  const { list } = await ctx.params;
  if (!LISTS.has(list)) return { fail: Response.json({ error: "Not found." }, { status: 404 }) };
  const userId = userIdFrom(request);
  if (!userId) return { fail: Response.json({ error: "Please log in again." }, { status: 401 }) };
  return { table: list, userId };
};

export async function GET(request: Request, ctx: RouteContext<"/api/lists/[list]">) {
  const { fail, table, userId } = await resolve(request, ctx);
  if (fail) return fail;
  const { data, error } = await db().from(table).select("items").eq("user_id", userId).maybeSingle();
  if (error) return Response.json({ error: "Couldn't load your data." }, { status: 500 });
  return Response.json({ items: data?.items ?? null });
}

export async function PUT(request: Request, ctx: RouteContext<"/api/lists/[list]">) {
  const { fail, table, userId } = await resolve(request, ctx);
  if (fail) return fail;
  const body = await request.json().catch(() => null);
  if (!valid(table, body?.items)) return Response.json({ error: "Bad list." }, { status: 400 });
  const { error } = await db().from(table).upsert({ user_id: userId, items: body.items });
  if (error) return Response.json({ error: "Couldn't save your data." }, { status: 500 });
  return Response.json({ ok: true });
}
