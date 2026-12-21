import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";

const site = path.resolve(import.meta.dirname, "..");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "model-visibility-test-"));
try {
  await build({
    entryPoints: [path.join(site, "shared/aggregate.ts"), path.join(site, "shared/modelVisibility.ts")],
    outdir: tmp, outExtension: { ".js": ".mjs" }, bundle: true, platform: "node", format: "esm",
  });
  const { aggregateLeaderboard, aggregateModelDetail } = await import(pathToFileURL(path.join(tmp, "aggregate.mjs")));
  const { isModelVisible, visibleTaskDetail, visibleTaskIndex } = await import(pathToFileURL(path.join(tmp, "modelVisibility.mjs")));
  const high = "deepseek-v4-1-flash-1017";
  const low = `${high}-low`;
  const max = `${high}-max`;
  assert.equal(isModelVisible(high), false);
  assert.equal(isModelVisible(`${high}-high`), false);
  assert.equal(isModelVisible(low), false);
  for (const id of [max, "deepseek-v4-1-flash-0910", "deepseek-v4-pro-0813", "gemini-4-argon-20261019"]) {
    assert.equal(isModelVisible(id), true, id);
  }

  const csvPath = path.join(site, "../reports/2608/rollout_metrics.csv");
  const csv = fs.readFileSync(csvPath, "utf8");
  const lines = csv.trim().split("\n");
  const header = lines[0].split(",");
  const slugCol = header.indexOf("model_slug");
  const highRows = lines.slice(1).filter((line) => line.split(",")[slugCol] === high);
  assert.equal(highRows.length, 150, "High data must remain in the source CSV");
  const leaderboard = aggregateLeaderboard(csv, "2026-10-23");
  assert.ok(leaderboard.entries.every((entry) => isModelVisible(entry.id)));
  const maxEntry = leaderboard.entries.find((entry) => entry.id === max);
  assert.equal(maxEntry.rollouts, 150);
  assert.equal(maxEntry.specScore, 0.8622);
  assert.equal(maxEntry.passAt1, 0.7733);
  assert.equal(leaderboard.stats.rollouts, leaderboard.entries.reduce((sum, entry) => sum + entry.rollouts, 0));
  assert.equal(leaderboard.stats.models, leaderboard.entries.length);

  const lowRows = highRows.map((line) => {
    const cells = line.split(",");
    cells[slugCol] = low;
    cells[header.indexOf("thinking_effort_web")] = "low";
    return cells.join(",");
  });
  assert.deepEqual(aggregateLeaderboard(`${csv.trim()}\n${lowRows.join("\n")}\n`, "2026-10-23"), leaderboard);
  const hiddenOnly = aggregateLeaderboard([lines[0], ...highRows, ...lowRows].join("\n"), "2026-10-23");
  assert.equal(hiddenOnly.entries.length, 0);
  assert.equal(hiddenOnly.stats.rollouts, 0);
  assert.equal(hiddenOnly.stats.binaryPassRate, 0);
  assert.equal(hiddenOnly.stats.meanReward, 0);
  assert.equal(hiddenOnly.benchmark.version, "v2");

  const models = [high, low, max].map((id) => ({ id, model: id, passed: 2, total: 3, trials: [] }));
  const task = { id: "example", results: { models, trials: { passed: 6, total: 9 } } };
  const original = JSON.stringify(task);
  const shown = visibleTaskDetail(task);
  assert.deepEqual(shown.results.models.map((model) => model.id), [max]);
  assert.deepEqual(shown.results.trials, { passed: 2, total: 3 });
  assert.equal(JSON.stringify(task), original);
  assert.deepEqual(visibleTaskDetail(shown), shown);

  const index = { version: "v2", tasks: [{ id: "example", models: 3, trials: { passed: 6, total: 9 } }, { id: "no-runs", models: 0, trials: { passed: 0, total: 0 } }] };
  const runs = models.flatMap((model) => [1, 2, 3].map((n) => ({ taskId: "example", modelSlug: model.id, pass: n < 3 })));
  const shownIndex = visibleTaskIndex(index, { version: "v2", runs });
  assert.equal(shownIndex.tasks[0].models, 1);
  assert.deepEqual(shownIndex.tasks[0].trials, { passed: 2, total: 3 });
  assert.deepEqual(shownIndex.tasks[1], index.tasks[1]);
  assert.equal(index.tasks[0].models, 3);
  assert.deepEqual(visibleTaskIndex(shownIndex, { version: "v2", runs }), shownIndex);
  assert.equal(aggregateModelDetail(csv, { version: "v2", tasks: [] }, high, "2026-10-23"), null);
  assert.ok(aggregateModelDetail(csv, { version: "v2", tasks: [] }, max, "2026-10-23").peers.every((entry) => isModelVisible(entry.id)));
  assert.equal(fs.readFileSync(csvPath, "utf8"), csv);
  console.log("High/Low hidden from public summaries; MAX and retained source data preserved.");
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
