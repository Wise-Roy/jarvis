import { checkPassword, sessionFor, USER_COLUMNS, type User } from "@/lib/auth";
import { db } from "@/lib/supabase";

// shortcut: no rate limit on attempts, scrypt only slows guessing; add one (per IP/username) before a public launch.
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const username = typeof body?.username === "string" ? body.username.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";

  const { data, error } = await db()
    .from("users")
    .select(`${USER_COLUMNS}, password_hash`)
    .eq("username", username)
    .maybeSingle<User & { password_hash: string }>();
  if (error) return Response.json({ error: "Can't reach the server right now." }, { status: 500 });
  if (!data) return Response.json({ error: "Wrong username or password." }, { status: 401 });

  const { password_hash, ...user } = data;
  if (!(await checkPassword(password, password_hash))) return Response.json({ error: "Wrong username or password." }, { status: 401 });
  return sessionFor(user);
}
