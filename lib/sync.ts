import { useSyncExternalStore } from "react";
import { setSession, type Session } from "./session";
import { createStore } from "./store";

// Per-user sync: localStorage caches the signed-in user's lists, /api/lists/<name> (Supabase) is the source of truth.
// shortcut: whole list, last write wins across devices; merge per item if two devices start clobbering each other.
type Synced = { start: (session: Session) => Promise<void>; flush: () => Promise<boolean>; wipe: () => void };
const lists: Synced[] = [];

// `seed` is what a brand-new user starts with, `empty` what the cache holds while nobody is signed in.
export function syncedStore<T>(name: "todos" | "clarity" | "outreach" | "learning" | "pp" | "vocab", seed: T, empty: T) {
  const store = createStore<T>(`jarvis-${name}`, seed);
  const OWNER = `jarvis-${name}-owner`; // user whose list is in the local cache
  const DIRTY = `jarvis-${name}-dirty`; // local edits not yet saved to the server
  let owner: Session | null = null; // edits are pushed only while set
  let timer: ReturnType<typeof setTimeout> | undefined;
  const dirtyListeners = new Set<() => void>();
  const setDirty = (dirty: boolean) => {
    if (dirty) localStorage.setItem(DIRTY, "1");
    else localStorage.removeItem(DIRTY);
    dirtyListeners.forEach((l) => l());
  };

  // Resolves to null when offline. An expired token logs out but keeps the cache, so the same user's unsaved edits survive re-login.
  const api = async (session: Session, init?: RequestInit) => {
    const res = await fetch(`/api/lists/${name}`, { ...init, cache: "no-store", headers: { Authorization: `Bearer ${session.token}`, "Content-Type": "application/json" } }).catch(() => null);
    if (res?.status === 401) {
      owner = null;
      setSession(null);
    }
    return res;
  };

  const push = async () => {
    const session = owner;
    if (!session) return false;
    const res = await api(session, { method: "PUT", body: JSON.stringify({ items: store.get() }) });
    if (res?.ok && owner === session) setDirty(false);
    return !!res?.ok;
  };

  store.subscribe(() => {
    if (!owner) return;
    setDirty(true);
    clearTimeout(timer);
    timer = setTimeout(push, 500);
  });

  lists.push({
    async start(session) {
      owner = null;
      const cached = localStorage.getItem(OWNER) === session.user.id;
      if (!cached) {
        // Never show one user's list to another.
        setDirty(false);
        store.set(() => empty);
      }
      if (cached && localStorage.getItem(DIRTY)) {
        // Offline edits from last time win over the server copy.
        owner = session;
        await push();
        return;
      }
      const res = await api(session);
      if (res?.status === 401) return;
      if (!res?.ok && !cached) return; // offline on a fresh device: don't overwrite the server copy with an empty list
      if (res?.ok) {
        const { items } = (await res.json()) as { items: T | null };
        store.set(() => items ?? seed);
      }
      localStorage.setItem(OWNER, session.user.id);
      owner = session;
    },
    async flush() {
      clearTimeout(timer);
      return !localStorage.getItem(DIRTY) || push();
    },
    wipe() {
      owner = null;
      localStorage.removeItem(OWNER);
      setDirty(false);
      store.set(() => empty);
    },
  });

  // True while local edits wait to reach the server, for a "syncing" indicator.
  const useDirty = () =>
    useSyncExternalStore(
      (l) => (dirtyListeners.add(l), () => void dirtyListeners.delete(l)),
      () => !!localStorage.getItem(DIRTY),
      () => false
    );

  return { ...store, useDirty };
}

// Back online: push edits that couldn't be saved while offline.
if (typeof window !== "undefined") window.addEventListener("online", () => lists.forEach((l) => l.flush()));

export const startSync = (session: Session) => Promise.all(lists.map((l) => l.start(session)));

// Call before signing out: saves pending edits, then wipes the local copies. False when the user chose to stay.
export async function stopSync() {
  const saved = (await Promise.all(lists.map((l) => l.flush()))).every(Boolean);
  if (!saved && !confirm("Some changes aren't saved yet. Log out and lose them?")) return false;
  lists.forEach((l) => l.wipe());
  return true;
}
