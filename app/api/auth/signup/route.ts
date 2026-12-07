import { hashPassword, sessionFor, USER_COLUMNS, type User } from "@/lib/auth";
import { db } from "@/lib/supabase";

const fail = (error: string, status = 400) => Response.json({ error }, { status });

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const text = (key: string) => (typeof body?.[key] === "string" ? body[key].trim() : "");
  const username = text("username").toLowerCase();
  const name = text("name");
  const email = text("email");
  const phone = text("phone");
  const password = typeof body?.password === "string" ? body.password : "";

  if (!/^[a-z0-9_]{3,20}$/.test(username)) return fail("Username: 3–20 letters, numbers or _.");
  if (!name || name.length > 60) return fail("Enter your name.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) return fail("Enter a valid email.");
  if (!/^\+?[0-9 ]{7,16}$/.test(phone)) return fail("Enter a valid contact number.");
  if (password.length < 8 || password.length > 200) return fail("Password needs at least 8 characters.");

  const { data, error } = await db()
    .from("users")
    .insert({ username, name, email, phone, password_hash: await hashPassword(password) })
    .select(USER_COLUMNS)
    .single<User>();
  if (error) return error.code === "23505" ? fail("That username is taken.", 409) : fail("Couldn't create the account. Try again.", 500);
  return sessionFor(data);
}
