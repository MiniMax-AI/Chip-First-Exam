import assert from "node:assert/strict";
import { formatMinutes } from "../src/lib/format.ts";

for (const [input, expected] of [
  [0, "0m"],
  [59.4, "59m"],
  [59.5, "1h 00m"],
  [60, "1h 00m"],
  [61.2, "1h 01m"],
  [119.4, "1h 59m"],
  [119.8, "2h 00m"],
  [120, "2h 00m"],
] as const) {
  assert.equal(formatMinutes(input), expected, String(input));
}
