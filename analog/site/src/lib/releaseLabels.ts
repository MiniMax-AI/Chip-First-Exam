import { getEdition, LATEST_EDITION } from "./editions.ts";

export const SITE_NAME = "Chip First Exam";
export const TRACK_NAME = "Analog";
export const RELEASE_LABEL = LATEST_EDITION.id;

export function releaseTitle(edition: string = LATEST_EDITION.id): string {
  return `${SITE_NAME} · ${TRACK_NAME} ${edition}`;
}

export const RELEASE_TIMELINE = LATEST_EDITION.timeline;

export function editionTimeline(edition: string = LATEST_EDITION.id) {
  return getEdition(edition).timeline;
}
