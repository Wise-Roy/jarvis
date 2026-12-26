import type { Session } from "./session";
import { localDay } from "./streak";
import { createStore } from "./store";
import { syncedStore } from "./sync";

// Learning: admin-managed modules of day-wise sub-modules, and each user's one note per sub-module.
export type SubModule = { id: string; title: string; dayNumber: number };
export type Word = { id: string; dayNumber: number; word: string; partOfSpeech: string; pronunciation: string; meaning: string; examples: string[] };
// "notes" modules have sub-modules; "vocab" modules have words. Cached copies from before `kind` existed read as notes.
export type Module = { id: string; name: string; kind?: "notes" | "vocab"; subModules: SubModule[]; words?: Word[] };
export type NoteFields = { learned: string; example: string; curiosity: string };
// completedOn: the local date the note was first completed, which is what counts toward the streak.
export type Note = NoteFields & { id: string; subModuleId: string; createdAt: number; updatedAt: number; isComplete: boolean; completedOn?: string };

// Notes sync like the other lists: written to localStorage first, pushed to the server when online.
const notes = syncedStore<Note[]>("learning", [], []);
export const useNotes = notes.useStore;
export const useNotesSyncing = notes.useDirty;

// Modules are shared, cached so the notebook still opens offline.
const modules = createStore<Module[]>("jarvis-learning-modules", []);
export const useModules = modules.useStore;

export const saveNote = (subModuleId: string, fields: Partial<NoteFields>) => {
  const now = Date.now();
  notes.set((ns) =>
    ns.some((n) => n.subModuleId === subModuleId)
      ? ns.map((n) => (n.subModuleId === subModuleId ? { ...n, ...fields, updatedAt: now } : n))
      : [...ns, { id: crypto.randomUUID(), subModuleId, learned: "", example: "", curiosity: "", ...fields, createdAt: now, updatedAt: now, isComplete: false }]
  );
};

export const completeNote = (subModuleId: string) =>
  notes.set((ns) => ns.map((n) => (n.subModuleId === subModuleId ? { ...n, isComplete: true, completedOn: n.completedOn ?? localDay() } : n)));

type Method = "GET" | "POST" | "PATCH" | "PUT" | "DELETE";

// Resolves to { error } or { data }. Admin edits need the network; notes don't.
export async function learningApi<T = unknown>(session: Session, method: Method, body?: object): Promise<{ error: string; data?: undefined } | { error: null; data: T }> {
  const res = await fetch("/api/learning", {
    method,
    cache: "no-store",
    headers: { Authorization: `Bearer ${session.token}`, "Content-Type": "application/json" },
    body: body && JSON.stringify(body),
  }).catch(() => null);
  if (!res) return { error: "Can't reach the server right now." };
  const data = await res.json().catch(() => ({}));
  if (!res.ok) return { error: data.error ?? "Something went wrong." };
  return { error: null, data };
}

export async function pullModules(session: Session) {
  const { error, data } = await learningApi<{ admin: boolean; modules: Module[]; noteCounts?: Record<string, number> }>(session, "GET");
  if (data) modules.set(() => data.modules);
  return { error, admin: !!data?.admin, noteCounts: data?.noteCounts ?? {} };
}
