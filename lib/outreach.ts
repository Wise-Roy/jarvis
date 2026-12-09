import { mergeSheet, type Lead, type Zone } from "./outreachSheet";
import type { Session } from "./session";
import { syncedStore } from "./sync";

// shortcut: deleted leads are kept as tombstones and /api/lists caps a list at 1000 items; prune or move to rows-per-lead past that.
const store = syncedStore<Lead[]>("outreach", [], []);

export const useLeads = store.useStore;

export const moveLead = (id: string, zone: Zone) => store.set((ls) => ls.map((l) => (l.id === id ? { ...l, zone } : l)));

const tombstone = (l: Lead): Lead => ({ id: l.id, zone: l.zone, deleted: true, data: {} });
export const removeLead = (id: string) => store.set((ls) => ls.map((l) => (l.id === id ? tombstone(l) : l)));
export const removeAllLeads = () => store.set((ls) => ls.map(tombstone));

// Pulls the sheet and merges new companies in. Resolves to an error message, or null.
export async function pullSheet(session: Session) {
  const res = await fetch("/api/outreach", { cache: "no-store", headers: { Authorization: `Bearer ${session.token}` } }).catch(() => null);
  if (!res) return "Can't reach the server right now.";
  const body = await res.json().catch(() => ({}));
  if (!res.ok) return (body.error as string) ?? "Couldn't sync the sheet.";
  const { leads } = mergeSheet(store.get(), body.rows);
  if (JSON.stringify(leads) !== JSON.stringify(store.get())) store.set(() => leads);
  return null;
}
