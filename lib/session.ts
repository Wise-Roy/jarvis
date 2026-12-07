import { createStore } from "./store";

export type User = { id: string; username: string; name: string; email: string; phone: string };
export type Session = { token: string; user: User };

// Kept in localStorage so the app stays logged in. The server rejects the JWT once it expires (30 days).
const store = createStore<Session | null>("jarvis-session", null);

export const useSession = store.useStore;
export const setSession = (session: Session | null) => store.set(() => session);
