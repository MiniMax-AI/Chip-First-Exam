const DISPLAY_NAMES: Record<string, string> = {
  "gemini-4-argon-20261019": "gemini-4-argon",
  "nemotron-3-5-super-vl-20261015": "nemotron-3-5-super-vl",
  "nemotron-3-5-super-vl-20261018": "nemotron-3-5-super-vl",
};

/** Display names only; dated cohort IDs, prices and source records stay intact. */
export function publicModelName(model: string): string {
  return DISPLAY_NAMES[model] ?? model;
}
