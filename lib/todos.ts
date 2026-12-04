import { cleanup, type Priority } from "./cleanup";
import { createStore } from "./store";

export type Todo = { id: string; raw: string; text: string; priority: Priority; due?: string; done: boolean };

export const SEED: Todo[] = [
  "Um remind me to ship the API Friday urgent",
  "Book the dentist dentist appointment tomorrow",
  "Uh read that design book someday",
].map((raw, i) => ({ id: `seed-${i}`, raw, done: false, ...cleanup(raw) }));

const store = createStore<Todo[]>("jarvis-todos", SEED);

export const useTodos = store.useStore;
export const setTodos = store.set;

export const addTodo = (raw: string): Todo => {
  const todo = { id: crypto.randomUUID(), raw, done: false, ...cleanup(raw) };
  setTodos((ts) => [todo, ...ts]);
  return todo;
};

export const updateTodo = (id: string, patch: Partial<Todo>) => setTodos((ts) => ts.map((t) => (t.id === id ? { ...t, ...patch } : t)));

export const removeTodo = (id: string) => setTodos((ts) => ts.filter((t) => t.id !== id));

export const listSummary = (todos: Todo[]) => {
  const pending = todos.filter((t) => !t.done);
  if (!pending.length) return "Your list is clear. Nice work.";
  return (
    `You have ${pending.length} pending task${pending.length > 1 ? "s" : ""}. ` +
    pending.map((t, i) => `${i + 1}. ${t.text}${t.due ? `, due ${t.due}` : ""}${t.priority === "high" ? ", high priority" : ""}.`).join(" ")
  );
};
