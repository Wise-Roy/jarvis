// Service worker only in production: in dev, chunk URLs are reused across edits, so its cache would serve stale code.
export function registerSW() {
  if (!("serviceWorker" in navigator)) return;
  if (process.env.NODE_ENV === "production") {
    navigator.serviceWorker.register("/sw.js").catch(() => {});
    return;
  }
  navigator.serviceWorker.getRegistrations().then((regs) => regs.forEach((r) => r.unregister()));
  caches?.keys().then((keys) => keys.filter((k) => k.startsWith("jarvis-")).forEach((k) => caches.delete(k)));
}
