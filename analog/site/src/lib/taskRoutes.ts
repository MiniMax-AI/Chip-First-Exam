export const TASKS_PATH = "/tasks";

const TASK_ID = "([a-z0-9][a-z0-9-]*)";
const MODEL_ID = "([a-z0-9][a-z0-9-]*)";
const RUN_ID = "(run-[1-9][0-9]*)";

export interface TaskRoute {
  taskId?: string;
  tasksPath: string;
}

export function matchTaskPath(path: string): TaskRoute | null {
  const match = path.match(new RegExp(`^${TASKS_PATH}(?:/${TASK_ID})?/?$`));
  if (!match) return null;
  return {
    taskId: match[1],
    tasksPath: TASKS_PATH,
  };
}

/** Redirect legacy versioned URLs (/task/v2/*, /models/v2/*) to clean versionless routes. */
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
