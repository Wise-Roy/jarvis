"use client";

import { useEffect, useState, type DragEvent } from "react";
import Icon from "@/components/Icon";
import { moveLead, pullSheet, removeAllLeads, removeLead, useLeads } from "@/lib/outreach";
import type { Lead, Zone } from "@/lib/outreachSheet";
import { useSession } from "@/lib/session";

const ZONES: { zone: Zone; label: string; hint: string; dot: string; over: string }[] = [
  { zone: "green", label: "Green zone", hint: "Highly possible", dot: "bg-emerald-500", over: "ring-emerald-500 bg-emerald-50" },
  { zone: "yellow", label: "Yellow zone", hint: "Medium chances", dot: "bg-amber-400", over: "ring-amber-400 bg-amber-50" },
  { zone: "red", label: "Red zone", hint: "Not possible", dot: "bg-red-500", over: "ring-red-500 bg-red-50" },
];

const SUMMARY = ["Country", "Opportunity Score"];
// Card fields in display order; Date Found + Country share the first line. Other sheet columns are hidden.
const DETAILS = ["Opportunity", "Opportunity Score", "Website", "Contact Person", "Email", "LinkedIn"];

// Only http(s) links from the sheet become clickable, so a cell can't smuggle in a javascript: URL.
const href = (key: string, value: string) =>
  key === "Email" ? `mailto:${value}` : /^https?:\/\//i.test(value) ? value : key === "Website" && /^[\w.-]+\.[a-z]{2,}/i.test(value) ? `https://${value}` : null;

export default function OutreachTab() {
  const session = useSession();
  const leads = useLeads().filter((l) => !l.deleted);
  const [syncing, setSyncing] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [over, setOver] = useState<Zone | null>(null);

  const sync = () => {
    if (!session) return;
    setSyncing(true);
    pullSheet(session).then((e) => {
      setError(e);
      setSyncing(false);
    });
  };

  // Pull new companies from the sheet each time the tab opens (the daily cron covers days the app isn't opened).
  useEffect(() => {
    if (!session) return;
    let live = true;
    pullSheet(session).then((e) => {
      if (!live) return;
      setError(e);
      setSyncing(false);
    });
    return () => {
      live = false;
    };
  }, [session]);

  const drop = (zone: Zone) => (e: DragEvent) => {
    e.preventDefault();
    setOver(null);
    const id = e.dataTransfer.getData("text/plain");
    if (id) moveLead(id, zone);
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-ink-900/50">{syncing ? "Syncing sheet…" : `${leads.length} Outreaches`}</p>
        <div className="flex gap-2">
          <button type="button" onClick={sync} disabled={syncing} className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-sm font-semibold ring-1 ring-ink-900/10 disabled:opacity-50">
            <Icon name="refresh" className={`h-4 w-4 ${syncing ? "animate-spin" : ""}`} />
            Sync
          </button>
          {leads.length > 0 && (
            <button
              type="button"
              onClick={() => confirm(`Delete all ${leads.length} companies? The sheet won't bring them back.`) && removeAllLeads()}
              className="rounded-full px-3 py-1.5 text-sm font-semibold text-orange-700 ring-1 ring-orange-700/20"
            >
              Delete all
            </button>
          )}
        </div>
      </div>

      {error && <p role="alert" className="rounded-2xl bg-orange-100 px-4 py-3 text-sm text-orange-800">{error}</p>}

      {ZONES.map(({ zone, label, hint, dot, over: overClass }) => {
        const inZone = leads.filter((l) => l.zone === zone);
        return (
          <section
            key={zone}
            aria-label={label}
            onDragOver={(e) => {
              e.preventDefault();
              setOver(zone);
            }}
            onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setOver(null)}
            onDrop={drop(zone)}
            className={`rounded-3xl p-3 ring-2 transition ${over === zone ? overClass : "ring-transparent bg-ink-900/[0.03]"}`}
          >
            <h2 className="mb-3 flex items-center gap-2 px-1 font-bold">
              <span className={`h-3 w-3 rounded-full ${dot}`} />
              {label}
              <span className="text-sm font-medium text-ink-900/50">{hint} · {inZone.length}</span>
            </h2>
            {inZone.length ? (
              <ul className="flex flex-col gap-2">
                {inZone.map((l) => (
                  <LeadCard key={l.id} lead={l} />
                ))}
              </ul>
            ) : (
              <p className="rounded-2xl border border-dashed border-ink-900/15 px-4 py-5 text-center text-sm text-ink-900/40">Drag companies here</p>
            )}
          </section>
        );
      })}
    </div>
  );
}

function LeadCard({ lead }: { lead: Lead }) {
  const d = lead.data;
  const details = DETAILS.filter((k) => d[k]).map((k) => [k, d[k]]);
  return (
    <li draggable onDragStart={(e) => e.dataTransfer.setData("text/plain", lead.id)} className="cursor-grab rounded-2xl bg-white ring-1 ring-ink-900/5 active:cursor-grabbing">
      <details className="group">
        <summary className="flex cursor-pointer list-none items-center gap-3 p-4 [&::-webkit-details-marker]:hidden">
          <span className="min-w-0 flex-1">
            <span className="block truncate font-semibold">{d.Company || lead.id}</span>
            <span className="mt-1 block truncate text-xs font-medium text-ink-900/50">
              {SUMMARY.map((k) => d[k] && (k === "Opportunity Score" ? `Score ${d[k]}` : d[k])).filter(Boolean).join(" · ")}
            </span>
          </span>
          <Icon name="arrow" className="h-5 w-5 shrink-0 rotate-90 text-ink-900/30 transition group-open:-rotate-90" />
        </summary>
        <dl className="flex flex-col gap-3 px-4 pb-4">
          {(d["Date Found"] || d.Country) && (
            <div className="flex flex-wrap gap-x-6 gap-y-3">
              {["Date Found", "Country"].map((k) => d[k] && (
                <div key={k}>
                  <dt className="text-sm font-bold text-ink-900">{k}</dt>
                  <dd className="text-xs text-ink-900/60">{d[k]}</dd>
                </div>
              ))}
            </div>
          )}
          {details.map(([k, v]) => {
            const link = href(k, v);
            return (
              <div key={k}>
                <dt className="text-sm font-bold text-ink-900">{k}</dt>
                <dd className="whitespace-pre-wrap break-words text-xs text-ink-900/60">
                  {link ? (
                    <a href={link} target="_blank" rel="noopener noreferrer" className="font-medium text-accent underline underline-offset-2">{v}</a>
                  ) : (
                    v
                  )}
                </dd>
              </div>
            );
          })}
        </dl>
        <div className="flex items-center gap-2 border-t border-ink-900/5 px-4 py-3">
          <span className="text-xs font-medium text-ink-900/50">Move to</span>
          {ZONES.map(({ zone, label, dot }) => (
            <button
              key={zone}
              type="button"
              onClick={() => moveLead(lead.id, zone)}
              disabled={zone === lead.zone}
              aria-label={`Move to ${label}`}
              className="grid h-8 w-8 place-items-center rounded-full ring-1 ring-ink-900/10 disabled:ring-2 disabled:ring-ink-900"
            >
              <span className={`h-3.5 w-3.5 rounded-full ${dot}`} />
            </button>
          ))}
          <button
            type="button"
            onClick={() => confirm(`Delete ${d.Company || lead.id}? The sheet won't bring it back.`) && removeLead(lead.id)}
            aria-label="Delete company"
            className="ml-auto grid h-8 w-8 place-items-center rounded-full text-ink-900/50"
          >
            <Icon name="trash" className="h-5 w-5" />
          </button>
        </div>
      </details>
    </li>
  );
}
