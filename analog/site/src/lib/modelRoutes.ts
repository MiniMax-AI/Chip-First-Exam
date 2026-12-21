import { editionModelPath, isRegisteredEdition, LATEST_EDITION } from "./editions.ts";

const EDITION_SEG = "([0-9]{4})";
const MODEL_ID = "([a-z0-9][a-z0-9-]*)";

export interface ModelRoute {
  id: string;
  edition: string;
  pinned: boolean;
}

export function modelPath(
  id: string,
  edition: string = LATEST_EDITION.id,
  pinned = false,
): string {
  return editionModelPath(id, edition, pinned);
}

export function matchModelPath(path: string): ModelRoute | null {
  const unprefixed = path.match(new RegExp(`^/models/${MODEL_ID}/?$`));
  if (unprefixed && unprefixed[1] !== "v2" && unprefixed[1] !== "v1") {
    return { id: unprefixed[1]!, edition: LATEST_EDITION.id, pinned: false };
  }
  const prefixed = path.match(new RegExp(`^/${EDITION_SEG}/models/${MODEL_ID}/?$`));
  if (prefixed && isRegisteredEdition(prefixed[1]!)) {
    return { id: prefixed[2]!, edition: prefixed[1]!, pinned: true };
  }
  return null;
}
