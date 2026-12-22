import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { DESIGN_SKILL_ROOT, matchDesignSkillPath } from "../src/lib/designSkillRoutes.ts";
import { EDITIONS, LATEST_EDITION } from "../src/lib/editions.ts";
import { pageHref, queryLocale } from "../src/lib/pageLocation.ts";
import { matchModelPath, modelPath } from "../src/lib/modelRoutes.ts";
import {
  legacyRedirect,
  matchEditionHomePath,
  matchTaskPath,
  matchTrialPath,
  TASKS_PATH,
} from "../src/lib/taskRoutes.ts";
import { isModelVisible } from "../shared/modelVisibility.ts";

assert.equal(LATEST_EDITION.id, "2608");
assert.equal(TASKS_PATH, "/tasks");

assert.equal(queryLocale("?metric=cost&lang=zh"), "zh");
assert.equal(queryLocale("?lang=en"), "en");
assert.equal(queryLocale("?lang=fr"), null);
assert.equal(pageHref("/tasks", "zh"), "/tasks?lang=zh");
assert.equal(pageHref("/?metric=cost#leaderboard", "en"), "/?metric=cost&lang=en#leaderboard");
assert.equal(pageHref("/2608/tasks/a?lang=en#solution", "zh"), "/2608/tasks/a?lang=en#solution");
assert.equal(pageHref("https://example.com/paper", "zh"), "https://example.com/paper");
assert.equal(pageHref("#leaderboard", "zh"), "#leaderboard");

// Default unprefixed routes resolve to LATEST_EDITION
assert.deepEqual(matchEditionHomePath("/"), { edition: LATEST_EDITION.id, pinned: false });
assert.deepEqual(matchTaskPath("/tasks"), {
  edition: LATEST_EDITION.id,
  pinned: false,
  taskId: undefined,
  tasksPath: "/tasks",
});
assert.deepEqual(matchTaskPath("/tasks/example-task"), {
  edition: LATEST_EDITION.id,
  pinned: false,
  taskId: "example-task",
  tasksPath: "/tasks",
});
assert.deepEqual(matchTrialPath("/tasks/example-task/runs/model-a/run-1"), {
  edition: LATEST_EDITION.id,
  pinned: false,
  taskId: "example-task",
  model: "model-a",
  run: "run-1",
  tasksPath: "/tasks",
});

// Permanent YYMM-prefixed archival routes resolve to that specific edition
assert.deepEqual(matchEditionHomePath("/2608"), { edition: "2608", pinned: true });
assert.equal(matchEditionHomePath("/9999"), null);
assert.deepEqual(matchTaskPath("/2608/tasks"), {
  edition: "2608",
  pinned: true,
  taskId: undefined,
  tasksPath: "/2608/tasks",
});
assert.deepEqual(matchTaskPath("/2608/tasks/example-task"), {
  edition: "2608",
  pinned: true,
  taskId: "example-task",
  tasksPath: "/2608/tasks",
});
assert.deepEqual(matchTrialPath("/2608/tasks/example-task/runs/model-a/run-1"), {
  edition: "2608",
  pinned: true,
  taskId: "example-task",
  model: "model-a",
  run: "run-1",
  tasksPath: "/2608/tasks",
});

// Legacy redirects
assert.equal(legacyRedirect("/task/v2"), "/tasks");
assert.equal(legacyRedirect("/task/v2/example-task"), "/tasks/example-task");
assert.equal(
  legacyRedirect("/task/v2/example-task/runs/model-a/run-1"),
  "/tasks/example-task/runs/model-a/run-1",
);
assert.equal(legacyRedirect("/review/v2-reference"), "/tasks");
assert.equal(legacyRedirect("/review/v2-reference/example-task"), "/tasks/example-task");
assert.equal(legacyRedirect("/v2/tasks/example-task"), "/tasks/example-task");
assert.equal(legacyRedirect("/models/v2/minimax-m4-20261130-max"), "/models/minimax-m4-20261130-max");

// Model routes (unprefixed latest + YYMM-pinned permalink)
assert.equal(modelPath("minimax-m4-20261130-max"), "/models/minimax-m4-20261130-max");
assert.equal(modelPath("minimax-m4-20261130-max", "2608", true), "/2608/models/minimax-m4-20261130-max");
assert.deepEqual(matchModelPath("/models/minimax-m4-20261130-max"), {
  id: "minimax-m4-20261130-max",
  edition: LATEST_EDITION.id,
  pinned: false,
});
assert.deepEqual(matchModelPath("/2608/models/minimax-m4-20261130-max"), {
  id: "minimax-m4-20261130-max",
  edition: "2608",
  pinned: true,
});
assert.equal(matchModelPath("/models/v2/minimax-m4-20261130-max"), null);

// Skill viewer routes
assert.equal(DESIGN_SKILL_ROOT, "/skills/design-analog-circuits");
assert.deepEqual(matchDesignSkillPath(DESIGN_SKILL_ROOT), { version: undefined });
assert.deepEqual(matchDesignSkillPath(`${DESIGN_SKILL_ROOT}/v1`), { version: "v1" });
assert.deepEqual(matchDesignSkillPath(`${DESIGN_SKILL_ROOT}/v2/`), { version: "v2" });
assert.deepEqual(matchDesignSkillPath(`${DESIGN_SKILL_ROOT}/v3`), { version: "v3" });
assert.deepEqual(matchDesignSkillPath(`${DESIGN_SKILL_ROOT}/v4`), { version: "v4" });
assert.equal(matchDesignSkillPath(`${DESIGN_SKILL_ROOT}/v5`), null);

// Verify static data integrity for every registered YYMM edition
const dataRoot = path.resolve(import.meta.dirname, "../public/data");
for (const edition of EDITIONS) {
  const dataDir = path.join(dataRoot, edition.id);
  const leaderboard = JSON.parse(fs.readFileSync(path.join(dataDir, "leaderboard.json"), "utf8"));
  const taskIndex = JSON.parse(fs.readFileSync(path.join(dataDir, "tasks/index.json"), "utf8"));
  assert.ok(leaderboard.entries.length > 0);
  assert.ok(leaderboard.entries.every((entry: { id: string }) => isModelVisible(entry.id)));
  assert.equal(taskIndex.tasks.length, 50);

  let totalBundledRuns = 0;
  for (const task of taskIndex.tasks) {
    const taskFile = path.join(dataDir, "tasks", `${task.id}.json`);
    const runFile = path.join(dataDir, "runs", `${task.id}.json`);
    assert.ok(fs.existsSync(taskFile), `Missing static task detail (${edition.id}): ${task.id}`);
    assert.ok(fs.existsSync(runFile), `Missing static run bundle (${edition.id}): ${task.id}`);
    const runs = JSON.parse(fs.readFileSync(runFile, "utf8"));
    for (const key of Object.keys(runs)) {
      const [modelSlug] = key.split("/");
      assert.ok(isModelVisible(modelSlug), `Hidden model leaked into run bundle: ${key}`);
      assert.notEqual(modelSlug, "gpt-5-5-xhigh", "Withdrawn cohort leaked into run bundle");
      totalBundledRuns += 1;
    }
  }
  if (edition.id === "2608") {
    assert.equal(leaderboard.entries.length, 33);
    assert.equal(totalBundledRuns, 4950);
  }
}

console.log("PASS  YYMM edition routes, permalinks, redirects, and static data bundles verified");
