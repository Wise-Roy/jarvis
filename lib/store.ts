import { useSyncExternalStore } from "react";

// Tiny localStorage-backed store. Server render uses `initial`; the client swaps in saved data after hydration.
export function createStore<T>(key: string, initial: T) {
  let cache: T | undefined;
  const listeners = new Set<() => void>();

  const get = (): T => {
    if (cache === undefined) {
      try {
        const saved = localStorage.getItem(key);
        cache = saved ? JSON.parse(saved) : initial;
      } catch {
        cache = initial;
      }
    }
    return cache as T;
  };

  const set = (fn: (prev: T) => T) => {
    cache = fn(get());
    try {
      localStorage.setItem(key, JSON.stringify(cache));
    } catch {}
    listeners.forEach((l) => l());
  };

  const subscribe = (l: () => void) => {
    listeners.add(l);
    return () => void listeners.delete(l);
  };

  const useStore = () => useSyncExternalStore(subscribe, get, () => initial);

  return { useStore, set, get, subscribe };
}
