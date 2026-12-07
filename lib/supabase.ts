import { createClient } from "@supabase/supabase-js";

// Server only: the secret key bypasses RLS. Never import this from client code.
export const db = () => {
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!key) throw new Error("Set SUPABASE_SECRET_KEY in .env (Supabase → Settings → API Keys → Secret key), then restart the server.");
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, { auth: { persistSession: false } });
};
