/** Undo/redo for the seating editor: snapshots of the whole plan. */
export type History<T> = {
  future: T[];
  /** Edits with the same key in quick succession (typing a name) undo as one. */
  lastKey: string | null;
  lastAt: number;
  past: T[];
  present: T;
};

const LIMIT = 100;
const COALESCE_MS = 1000;

export function createHistory<T>(present: T): History<T> {
  return { future: [], lastAt: 0, lastKey: null, past: [], present };
}

export function pushHistory<T>(
  history: History<T>,
  next: T,
  key: string | null = null,
  now = Date.now(),
): History<T> {
  const coalesce = key !== null && key === history.lastKey && now - history.lastAt < COALESCE_MS;

  return {
    future: [],
    lastAt: now,
    lastKey: key,
    past: coalesce ? history.past : [...history.past, history.present].slice(-LIMIT),
    present: next,
  };
}

export function undoHistory<T>(history: History<T>): History<T> {
  const previous = history.past.at(-1);

  if (previous === undefined) {
    return history;
  }

  return {
    future: [history.present, ...history.future],
    lastAt: 0,
    lastKey: null,
    past: history.past.slice(0, -1),
    present: previous,
  };
}

export function redoHistory<T>(history: History<T>): History<T> {
  const [next, ...future] = history.future;

  if (next === undefined) {
    return history;
  }

  return {
    future,
    lastAt: 0,
    lastKey: null,
    past: [...history.past, history.present].slice(-LIMIT),
    present: next,
  };
}
