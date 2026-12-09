// Run: npx tsx --test lib/outreachSheet.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { mergeSheet, parseCsv, sheetRows, zoneFromScore, type Lead, type Row } from "./outreachSheet";

test("CSV with quoted commas, newlines and escaped quotes", () => {
  assert.deepEqual(parseCsv('a,b\r\n"x, y","line1\nline2 ""hi"""\n'), [["a", "b"], ["x, y", 'line1\nline2 "hi"']]);
});

test("rows keyed by header", () => {
  assert.deepEqual(sheetRows("Company,Website\nAcme , acme.io"), [{ Company: "Acme", Website: "acme.io" }]);
});

test("score to zone", () => {
  assert.equal(zoneFromScore("8"), "green");
  assert.equal(zoneFromScore("55"), "yellow");
  assert.equal(zoneFromScore("2/10"), "red");
  assert.equal(zoneFromScore("High"), "green");
  assert.equal(zoneFromScore(""), "yellow");
});

test("merge adds new on top, keeps zones, never revives deleted, dedupes by website", () => {
  const leads: Lead[] = [
    { id: "acme.io", zone: "red", data: { Company: "Acme", Status: "New" } },
    { id: "gone.com", zone: "green", deleted: true, data: {} },
  ];
  const rows: Row[] = [
    { Company: "Acme", Website: "https://www.acme.io/about", Status: "Contacted", "Opportunity Score": "9" },
    { Company: "Gone", Website: "gone.com", "Opportunity Score": "9" },
    { Company: "New One", Website: "", "Opportunity Score": "9" },
    { Company: "", Website: "" },
  ];
  const { leads: merged, added } = mergeSheet(leads, rows);
  assert.equal(added, 1);
  assert.deepEqual(merged.map((l) => [l.id, l.zone, !!l.deleted]), [["new one", "green", false], ["acme.io", "red", false], ["gone.com", "green", true]]);
  assert.equal(merged[1].data.Status, "Contacted");
  assert.equal(mergeSheet(merged, rows).added, 0);
});
