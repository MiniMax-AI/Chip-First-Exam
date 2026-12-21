import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";
import { CHANGE_LOG } from "../src/lib/changeLog.ts";
import { modelLabel } from "../src/lib/format.ts";

// Each day once, newest first, a few short sentences.
const dates = CHANGE_LOG.map((day) => day.date);
assert.ok(dates.every((date) => /^\d{4}-\d{2}-\d{2}$/.test(date)), "dates are YYYY-MM-DD");
assert.deepEqual([...dates].sort().reverse(), dates, "days are newest first");
assert.equal(new Set(dates).size, dates.length, "each day appears once");
for (const { date, items } of CHANGE_LOG) {
  assert.ok(items.length >= 1 && items.length <= 6, `${date}: one to six changes`);
  for (const item of items) {
    assert.match(item, /\.$/, `${date}: a change is a sentence`);
    assert.ok(item.length <= 300, `${date}: a change stays short`);
  }
}

// Every model on the public V2 leaderboard is named on exactly one day.
const site = path.resolve(import.meta.dirname, "..");
const temporary = fs.mkdtempSync(path.join(os.tmpdir(), "changelog-"));
try {
  await build({ entryPoints: [path.join(site, "shared/aggregate.ts")], outdir: temporary,
    outExtension: { ".js": ".mjs" }, bundle: true, platform: "node", format: "esm", logLevel: "silent" });
  const { aggregateLeaderboard } = await import(pathToFileURL(path.join(temporary, "aggregate.mjs")));
  const csv = fs.readFileSync(path.join(site, "../reports/2608/rollout_metrics.csv"), "utf8");
  const labels = aggregateLeaderboard(csv, "changelog-test").entries.map(modelLabel);
  assert.ok(labels.length > 0);
  const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const missing = [];
  for (const label of labels) {
    const named = new RegExp(`(?<![\\w.-])${escape(label)}(?![\\w-]|\\.\\w)`);
    const days = CHANGE_LOG.filter((day) => day.items.some((item) => named.test(item)));
    if (days.length !== 1) missing.push(`${label} (named on ${days.length} days)`);
  }
  assert.deepEqual(missing, [], "add a changelog sentence for each published V2 model");
  console.log(`Changelog: ${CHANGE_LOG.length} days; all ${labels.length} public V2 models are named once.`);
} finally {
  fs.rmSync(temporary, { recursive: true, force: true });
}
