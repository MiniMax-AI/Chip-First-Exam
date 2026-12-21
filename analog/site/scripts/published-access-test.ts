import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { DESIGN_SKILL_ROOT, matchDesignSkillPath } from "../src/lib/designSkillRoutes.ts";
import { matchModelPath, modelPath } from "../src/lib/modelRoutes.ts";
import { legacyRedirect, matchTaskPath, TASKS_PATH } from "../src/lib/taskRoutes.ts";
import { isModelVisible } from "../shared/modelVisibility.ts";

assert.equal(TASKS_PATH, "/tasks");
assert.equal(matchTaskPath("/tasks")?.taskId, undefined);
assert.equal(matchTaskPath("/tasks/example-task")?.taskId, "example-task");
assert.equal(matchTaskPath("/tasks/example-task")?.tasksPath, "/tasks");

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

assert.equal(modelPath("minimax-m4-20261130-max"), "/models/minimax-m4-20261130-max");
assert.deepEqual(matchModelPath("/models/minimax-m4-20261130-max"), {
  id: "minimax-m4-20261130-max",
});
assert.equal(matchModelPath("/models/v2/minimax-m4-20261130-max"), null);

assert.equal(DESIGN_SKILL_ROOT, "/skills/design-analog-circuits");
assert.deepEqual(matchDesignSkillPath(DESIGN_SKILL_ROOT), { version: undefined });
assert.deepEqual(matchDesignSkillPath(`${DESIGN_SKILL_ROOT}/v1`), { version: "v1" });
assert.deepEqual(matchDesignSkillPath(`${DESIGN_SKILL_ROOT}/v2/`), { version: "v2" });
assert.deepEqual(matchDesignSkillPath(`${DESIGN_SKILL_ROOT}/v3`), { version: "v3" });
assert.deepEqual(matchDesignSkillPath(`${DESIGN_SKILL_ROOT}/v4`), { version: "v4" });
assert.equal(matchDesignSkillPath(`${DESIGN_SKILL_ROOT}/v5`), null);

// Verify static data integrity: 33 visible models, 50 tasks, 4950 visible runs, zero hidden models.
const dataDir = path.resolve(import.meta.dirname, "../public/data");
const leaderboard = JSON.parse(fs.readFileSync(path.join(dataDir, "leaderboard.json"), "utf8"));
const taskIndex = JSON.parse(fs.readFileSync(path.join(dataDir, "tasks/index.json"), "utf8"));
assert.equal(leaderboard.entries.length, 33);
assert.ok(leaderboard.entries.every((entry: { id: string }) => isModelVisible(entry.id)));
assert.equal(taskIndex.tasks.length, 50);

let totalBundledRuns = 0;
for (const task of taskIndex.tasks) {
  const taskFile = path.join(dataDir, "tasks", `${task.id}.json`);
  const runFile = path.join(dataDir, "runs", `${task.id}.json`);
  assert.ok(fs.existsSync(taskFile), `Missing static task detail: ${task.id}`);
  assert.ok(fs.existsSync(runFile), `Missing static run bundle: ${task.id}`);
  const runs = JSON.parse(fs.readFileSync(runFile, "utf8"));
  for (const key of Object.keys(runs)) {
    const [modelSlug] = key.split("/");
    assert.ok(isModelVisible(modelSlug), `Hidden model leaked into run bundle: ${key}`);
    assert.notEqual(modelSlug, "gpt-5-5-xhigh", "Withdrawn cohort leaked into run bundle");
    totalBundledRuns += 1;
  }
}
assert.equal(totalBundledRuns, 4950);

console.log("PASS  versionless routes, legacy redirects, and static data bundles verified (50 tasks, 33 models, 4950 runs)");
