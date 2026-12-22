import type { MouseEvent } from "react";
import type { TaskIndexEntry } from "./types";

export type CatalogOrder = "original" | "asc" | "desc";

// One history entry holds the catalog, the next holds the current detail.
// New tabs and shared task URLs have neither and use the published order.
export interface CatalogSnapshot {
  tasksPath: string;
  categories: string[];
  verifications: string[];
  processes: string[];
  simulators: string[];
  query: string;
  order: CatalogOrder;
  chartsOpen: boolean;
  expanded: string[];
  scrollY: number;
  origin: string;
  fromChart: boolean;
}

export function catalogSnapshot(tasksPath: string) {
  const saved: CatalogSnapshot | undefined =
    typeof window === "undefined" ? undefined : window.history.state?.taskCatalog;
  return saved?.tasksPath === tasksPath ? saved : undefined;
}

export function catalogTaskIds(tasksPath: string): string[] | undefined {
  const state = typeof window === "undefined" ? undefined : window.history.state;
  return state?.tasksPath === tasksPath && Array.isArray(state.taskIds) ? state.taskIds : undefined;
}

export function taskSequence(tasks: TaskIndexEntry[], id: string, ids?: string[]) {
  if (!ids?.includes(id)) return tasks;
  const byId = new Map(tasks.map((entry) => [entry.id, entry]));
  return ids.map((key) => byId.get(key)).filter((entry) => entry !== undefined);
}

export function isPlainClick(event: MouseEvent<HTMLAnchorElement>) {
  return !event.defaultPrevented && event.button === 0 &&
    !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}
