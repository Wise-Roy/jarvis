import { timingSafeEqual } from "node:crypto";
import { userIdFrom } from "@/lib/auth";
import { mergeSheet, sheetRows, type Lead } from "@/lib/outreachSheet";
import { db } from "@/lib/supabase";

// Outreach leads from the research Google Sheet ("anyone with the link" CSV export), private to the user OUTREACH_USER_ID.
// The app calls this with the user's JWT and merges the rows itself (so it never races its own unsaved edits).
// Vercel Cron calls it daily with CRON_SECRET (see vercel.json) and the merge is saved straight into the user's outreach row.
const isCron = (request: Request) => {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
};

export async function GET(request: Request) {
  const owner = process.env.OUTREACH_USER_ID;
  const url = process.env.OUTREACH_SHEET_CSV_URL;
  if (!owner || !url) return Response.json({ error: "Outreach isn't set up yet. Set OUTREACH_SHEET_CSV_URL and OUTREACH_USER_ID on the server." }, { status: 503 });
  const cron = isCron(request);
  if (!cron && userIdFrom(request) !== owner) return Response.json({ error: "Outreach isn't available for this account." }, { status: 403 });

  const sheet = await fetch(url, { cache: "no-store" }).catch(() => null);
  if (!sheet?.ok) return Response.json({ error: "Couldn't read the Google Sheet. Check it's shared as \"anyone with the link\"." }, { status: 502 });
  const rows = sheetRows(await sheet.text());
  if (!cron) return Response.json({ rows });

  const { data, error } = await db().from("outreach").select("items").eq("user_id", owner).maybeSingle();
  if (error) return Response.json({ error: "Couldn't load outreach." }, { status: 500 });
  const { leads, added } = mergeSheet((data?.items as Lead[] | undefined) ?? [], rows);
  if (!added && data) return Response.json({ added });
  const { error: saveError } = await db().from("outreach").upsert({ user_id: owner, items: leads });
  if (saveError) return Response.json({ error: "Couldn't save outreach." }, { status: 500 });
  return Response.json({ added });
}
