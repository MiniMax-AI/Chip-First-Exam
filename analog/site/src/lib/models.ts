/** Default selection: every available model. */
export function defaultVisibleIds(entries: Array<{ id: string }>): Set<string> {
  return new Set(entries.map((entry) => entry.id));
}
