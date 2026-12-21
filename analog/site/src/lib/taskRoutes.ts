import { editionTasksPath, isRegisteredEdition, LATEST_EDITION } from "./editions.ts";

export const TASKS_PATH = "/tasks";

const EDITION_SEG = "([0-9]{4})";
const TASK_ID = "([a-z0-9][a-z0-9-]*)";
const MODEL_ID = "([a-z0-9][a-z0-9-]*)";
const RUN_ID = "(run-[1-9][0-9]*)";

export interface TaskRoute {
  edition: string;
  pinned: boolean;
  taskId?: string;
  tasksPath: string;
}

export interface TrialRoute {
  edition: string;
  pinned: boolean;
  taskId: string;
  model: string;
  run: string;
  tasksPath: string;
}

export function matchTaskPath(path: string): TaskRoute | null {
  const unprefixed = path.match(new RegExp(`^/tasks(?:/${TASK_ID})?/?$`));
  if (unprefixed) {
    return {
      edition: LATEST_EDITION.id,
      pinned: false,
      taskId: unprefixed[1],
      tasksPath: TASKS_PATH,
    };
  }
  const prefixed = path.match(new RegExp(`^/${EDITION_SEG}/tasks(?:/${TASK_ID})?/?$`));
  if (prefixed && isRegisteredEdition(prefixed[1]!)) {
    const edition = prefixed[1]!;
    return {
      edition,
      pinned: true,
      taskId: prefixed[2],
      tasksPath: editionTasksPath(edition, true),
    };
  }
  return null;
}

export function matchTrialPath(path: string): TrialRoute | null {
  const unprefixed = path.match(
    new RegExp(`^/tasks/${TASK_ID}/runs/${MODEL_ID}/${RUN_ID}/?$`),
  );
  if (unprefixed) {
    return {
      edition: LATEST_EDITION.id,
      pinned: false,
      taskId: unprefixed[1]!,
      model: unprefixed[2]!,
      run: unprefixed[3]!,
      tasksPath: TASKS_PATH,
    };
  }
  const prefixed = path.match(
    new RegExp(`^/${EDITION_SEG}/tasks/${TASK_ID}/runs/${MODEL_ID}/${RUN_ID}/?$`),
  );
  if (prefixed && isRegisteredEdition(prefixed[1]!)) {
    const edition = prefixed[1]!;
    return {
      edition,
      pinned: true,
      taskId: prefixed[2]!,
      model: prefixed[3]!,
      run: prefixed[4]!,
      tasksPath: editionTasksPath(edition, true),
    };
  }
  return null;
}

export function matchEditionHomePath(path: string): { edition: string; pinned: boolean } | null {
  if (path === "/" || path === "") {
    return { edition: LATEST_EDITION.id, pinned: false };
  }
  const match = path.match(new RegExp(`^/${EDITION_SEG}/?$`));
  if (match && isRegisteredEdition(match[1]!)) {
    return { edition: match[1]!, pinned: true };
  }
  return null;
}

/** Redirect legacy versioned URLs (/task/v2/*, /models/v2/*) to clean routes. */
export function legacyRedirect(path: string): string | null {
  if (/^\/(?:task\/v2|v2(?:\/tasks)?|review\/v2-reference)\/?$/.test(path)) return TASKS_PATH;
  const detail = path.match(
    new RegExp(`^/(?:task/v2|v2/tasks|review/v2-reference)/${TASK_ID}/?$`),
  );
  if (detail) return `${TASKS_PATH}/${detail[1]}`;
  const trial = path.match(
    new RegExp(`^/task/v2/${TASK_ID}/runs/${MODEL_ID}/${RUN_ID}/?$`),
  );
  if (trial) return `${TASKS_PATH}/${trial[1]}/runs/${trial[2]}/${trial[3]}`;
  const model = path.match(new RegExp(`^/models/v2/${MODEL_ID}/?$`));
  return model ? `/models/${model[1]}` : null;
}
