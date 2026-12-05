import { useEffect, useRef, useState } from "react";
import { addTodo, type Todo } from "./todos";

export type SyncStatus = "off" | "ok" | "bad-key" | "offline";

// Pulls Siri-added tasks from /api/inbox when the app opens or comes back to the foreground.
// Inbox ids become todo ids, so a retry after a failed DELETE never duplicates a task.
export function useInboxSync(key: string, onAdded: (todo: Todo) => void) {
  const [status, setStatus] = useState<SyncStatus>("off");
  const onAddedRef = useRef(onAdded);

  useEffect(() => {
    onAddedRef.current = onAdded;
  });

  useEffect(() => {
    if (!key) return;
    const headers = { Authorization: `Bearer ${key}` };
    let busy = false;

    const pull = async () => {
      if (busy || document.visibilityState !== "visible") return;
      busy = true;
      try {
        const res = await fetch("/api/inbox", { headers, cache: "no-store" });
        if (!res.ok) {
          setStatus(res.status === 401 ? "bad-key" : "offline");
          return;
        }
        const { items } = (await res.json()) as { items: { id: string; raw: string }[] };
        setStatus("ok");
        if (!items.length) return;
        let last: Todo | undefined;
        for (const item of items) last = addTodo(item.raw, item.id);
        if (last) onAddedRef.current(last);
        await fetch("/api/inbox", { method: "DELETE", headers: { ...headers, "Content-Type": "application/json" }, body: JSON.stringify({ ids: items.map((i) => i.id) }) });
      } catch {
        setStatus("offline");
      } finally {
        busy = false;
      }
    };

    pull();
    document.addEventListener("visibilitychange", pull);
    return () => document.removeEventListener("visibilitychange", pull);
  }, [key]);

  return key ? status : "off";
}
