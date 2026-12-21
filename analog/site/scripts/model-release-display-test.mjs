import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";
import { publicModelName } from "../shared/modelNames.ts";
import { releaseMonths, V2_RELEASE_DATES } from "../src/lib/releaseDates.ts";

assert.equal(publicModelName("gemini-4-argon-20261019"), "gemini-4-argon");
assert.equal(publicModelName("nemotron-3-5-super-vl-20261015"), "nemotron-3-5-super-vl");
assert.equal(publicModelName("nemotron-3-5-super-vl-20261018"), "nemotron-3-5-super-vl");
assert.equal(publicModelName("deepseek-v4-1-flash-1017"), "deepseek-v4-1-flash-1017");
assert.equal(publicModelName("kimi-k3.1-pro"), "kimi-k3.1-pro");
const october = 2026 * 12 + 9;
assert.equal(V2_RELEASE_DATES["kimi-k3.1-pro"], "2026-10");
assert.equal(releaseMonths("2026-10"), october + 0.5);
assert.equal(releaseMonths("2026-10-15"), october + 14.5 / 31);
assert.ok(Object.values(V2_RELEASE_DATES).every(date => Number.isFinite(releaseMonths(date))));
assert.equal(V2_RELEASE_DATES["gemini-4-argon"], V2_RELEASE_DATES["gemini-4-argon-20261019"]);
assert.equal(V2_RELEASE_DATES["nemotron-3-5-super-vl"], V2_RELEASE_DATES["nemotron-3-5-super-vl-20261015"]);

const site = path.resolve(import.meta.dirname, "..");
const temporary = fs.mkdtempSync(path.join(os.tmpdir(), "model-release-display-"));
try {
  await build({ entryPoints: [path.join(site, "shared/aggregate.ts")], outdir: temporary,
    outExtension: { ".js": ".mjs" }, bundle: true, platform: "node", format: "esm" });
  const { aggregateLeaderboard } = await import(pathToFileURL(path.join(temporary, "aggregate.mjs")));
  const csvPath = path.join(site, "../reports/2608/rollout_metrics.csv");
  const csv = fs.readFileSync(csvPath, "utf8");
  const leaderboard = aggregateLeaderboard(csv, "2026-10-26");
  const named = leaderboard.entries.filter(e => /^(gemini-4-argon|nemotron-3-5-super-vl)/.test(e.id));
  assert.equal(named.length, 2);
  for (const entry of named) {
    assert.match(entry.id, /\d{8}/);
    assert.doesNotMatch(entry.model, /\d{8}/);
    assert.equal(entry.rollouts, 150);
    assert.ok(V2_RELEASE_DATES[entry.model]);
  }
  const kimi = leaderboard.entries.find(e => e.id === "kimi-k3-1-pro-20261026-max");
  assert.equal(kimi.passAt1, 0.88);
  assert.equal(kimi.specScore, 0.9528);
  assert.equal(releaseMonths(V2_RELEASE_DATES[kimi.model]), october + 0.5);
  assert.equal(fs.readFileSync(csvPath, "utf8"), csv);
  const source = fs.readFileSync(path.join(site, "scripts", "build-static-data.mjs"), "utf8");
  assert.match(source, /model: publicModelName\(/);
  console.log("Release chart includes Kimi in October; Gemini/Nemotron display names omit dates without changing cohort IDs.");
} finally {
  fs.rmSync(temporary, { recursive: true, force: true });
}
