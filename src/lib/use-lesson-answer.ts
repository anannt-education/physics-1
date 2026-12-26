import { useState, useSyncExternalStore, type Dispatch, type SetStateAction } from "react";

type LessonAnswers = {
  read(id: string): unknown;
  write(id: string, value: unknown): void;
  subscribe(fn: () => void): () => void;
};

const empty = () => undefined;
const offline = () => empty;

// Only the authenticated Study host supplies this store. Outside lessons,
// including exam mode, retain ordinary component state.
export function useLessonAnswer<T>(id: string, initial: T): [T, Dispatch<SetStateAction<T>>] {
  const [local, setLocal] = useState({ id, value: initial });
  if (local.id !== id) setLocal({ id, value: initial });
  const store = typeof window !== "undefined" &&
    /^\/[^/]+\/(learn|lesson|lessons|topic)\//.test(window.location.pathname)
    ? (window as Window & { studyAnswers?: LessonAnswers }).studyAnswers : undefined;
  const saved = useSyncExternalStore(store?.subscribe ?? offline, () => store?.read(id), empty);
  if (!store) return [local.value, next => setLocal(prev => ({
    id, value: typeof next === "function" ? (next as (prev: T) => T)(prev.value) : next,
  }))];
  const value = saved === undefined ? initial : saved as T;
  return [value, next => {
    const current = store.read(id);
    store.write(id, typeof next === "function"
      ? (next as (prev: T) => T)(current === undefined ? initial : current as T)
      : next);
  }];
}
