// Outreach leads from the research Google Sheet. Pure helpers, shared by the server (daily cron) and the app (sync on open).
export type Zone = "green" | "yellow" | "red";
export type Row = Record<string, string>; // sheet header → cell, e.g. { Company: "Acme", "Opportunity Score": "8" }
export type Lead = { id: string; zone: Zone; deleted?: true; data: Row };

// RFC 4180 CSV: quoted fields may hold commas, newlines and "" escapes (long pitches do).
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else if (c !== "\r") field += c;
  }
  if (field || row.length) rows.push([...row, field]);
  return rows;
}

export function sheetRows(csv: string): Row[] {
  const [header = [], ...rows] = parseCsv(csv);
  const keys = header.map((h) => h.trim());
  return rows.map((r) => Object.fromEntries(keys.flatMap((k, i) => (k ? [[k, (r[i] ?? "").trim()]] : []))));
}

// One lead per company: the website's host, else the company name. Rows with neither are skipped.
const keyOf = (row: Row) =>
  (row.Website ?? "").toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/[/?#].*$/, "") || (row.Company ?? "").toLowerCase().trim();

export function zoneFromScore(score = ""): Zone {
  if (/high/i.test(score)) return "green";
  if (/low/i.test(score)) return "red";
  const n = parseFloat(score);
  if (Number.isNaN(n)) return "yellow";
  const pct = n <= 10 ? n * 10 : n; // shortcut: assumes a score out of 10 or out of 100; change if the sheet uses another scale
  return pct >= 70 ? "green" : pct >= 40 ? "yellow" : "red";
}

// New companies go on top with a zone from their score. Known ones get fresh sheet data but keep the zone you gave them.
// Deleted ones stay deleted: their tombstone blocks the sheet from adding them again.
export function mergeSheet(leads: Lead[], rows: Row[]) {
  const byId = new Map(leads.map((l) => [l.id, l]));
  const added: string[] = [];
  for (const data of rows) {
    const id = keyOf(data);
    if (!id) continue;
    const old = byId.get(id);
    if (!old) added.push(id);
    if (!old?.deleted) byId.set(id, { id, zone: old?.zone ?? zoneFromScore(data["Opportunity Score"]), data });
  }
  // Appended rows are newest at the bottom of the sheet, so reverse them to show newest first.
  return { leads: [...added.reverse(), ...leads.map((l) => l.id)].map((id) => byId.get(id)!), added: added.length };
}
