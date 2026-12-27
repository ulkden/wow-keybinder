import type { Layout } from './layout.ts';

/** Whole layouts, not reverse edits. Hold it in `$state.raw`: a proxy breaks object identity. */
export interface History {
  readonly past: readonly Layout[];
  readonly present: Layout;
}

export function startHistory(layout: Layout): History {
  return { past: [], present: layout };
}

/** An edit that changed nothing returned the same layout, and adds no step. */
export function record(history: History, layout: Layout): History {
  if (layout === history.present) return history;
  return { past: [...history.past, history.present], present: layout };
}

export function undo(history: History): History {
  const previous = history.past.at(-1);
  return previous ? { past: history.past.slice(0, -1), present: previous } : history;
}
