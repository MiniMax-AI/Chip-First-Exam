const MODEL_ID = "([a-z0-9][a-z0-9-]*)";

export interface ModelRoute {
  id: string;
}

export function modelPath(id: string): string {
  return `/models/${id}`;
}

export function matchModelPath(path: string): ModelRoute | null {
  const match = path.match(new RegExp(`^/models/${MODEL_ID}/?$`));
  if (!match || match[1] === "v2" || match[1] === "v1") return null;
  return { id: match[1] };
}
