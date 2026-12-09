import { syncedStore } from "./sync";

// Clarity: a question asked by voice, then any number of typed answers to it over time (newest first).
export type Answer = { id: string; text: string; at: number };
export type Question = { id: string; text: string; at: number; answers: Answer[] };

const store = syncedStore<Question[]>("clarity", [], []);

export const useQuestions = store.useStore;

export const addQuestion = (text: string): Question => {
  const question = { id: crypto.randomUUID(), text: text.trim(), at: Date.now(), answers: [] };
  store.set((qs) => [question, ...qs]);
  return question;
};

export const editQuestion = (id: string, text: string) => store.set((qs) => qs.map((q) => (q.id === id ? { ...q, text: text.trim() } : q)));

export const removeQuestion =(id: string) => store.set((qs) => qs.filter((q) => q.id !== id));

const updateAnswers = (questionId: string, fn: (answers: Answer[]) => Answer[]) =>
  store.set((qs) => qs.map((q) => (q.id === questionId ? { ...q, answers: fn(q.answers) } : q)));

export const addAnswer = (questionId: string, text: string) =>
  updateAnswers(questionId, (as) => [{ id: crypto.randomUUID(), text: text.trim(), at: Date.now() }, ...as]);

export const removeAnswer = (questionId: string, answerId: string) => updateAnswers(questionId, (as) => as.filter((a) => a.id !== answerId));
