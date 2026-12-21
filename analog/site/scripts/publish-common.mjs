import fs from "node:fs";
import path from "node:path";

const TASK_ID_RE = /^[a-z0-9][a-z0-9-]*$/;
const MODEL_ID_RE = /^[a-z0-9][a-z0-9-]*$/;
const RUN_RE = /^run-([1-9][0-9]*)\.jsonl$/;
const RUN_DIR_RE = /^run-([1-9][0-9]*)$/;
const SKIP_DIRS = new Set(["circuits", "results"]);
const VERSION_DIRS = new Set(["v2"]);

// This historical V2 cohort is retained in the repository for provenance but
// withdrawn from the current public release.  The replacement run uses a
// different stable storage slug and carries the former public GPT-5.5 XHigh
// metadata, so filtering here prevents the two cohorts from appearing as two
// leaderboard entries or two sets of public trajectories.
export const V2_WITHDRAWN_MODEL_SLUGS = new Set(["gpt-5-5-xhigh"]);

/**
 * Discover the exact run set that is eligible for publication.
 *
 * A top-level directory is not enough: every returned task has at least one
 * run JSONL and every run has the circuit required by the trajectory page.
 * Both task and trajectory publishers consume this discovery directly so
 * every adopted trajectory with a circuit is represented on the public site.
 */
export function discoverAdoptedRuns(adoptedDir, taskPackageResolver) {
  const runs = [];
  for (const taskEntry of fs.readdirSync(adoptedDir, { withFileTypes: true })) {
    if (!taskEntry.isDirectory()) continue;
    const taskId = taskEntry.name;
    if (VERSION_DIRS.has(taskId)) continue;
    if (!TASK_ID_RE.test(taskId)) throw new Error(`Unexpected task id: "${taskId}"`);
    const packageDir = typeof taskPackageResolver === "function"
      ? taskPackageResolver(taskId)
      : path.join(taskPackageResolver, taskId);
    if (!fs.existsSync(path.join(packageDir, "task.toml"))) {
      throw new Error(`Adopted task "${taskId}" has no registered task package`);
    }

    const taskDir = path.join(adoptedDir, taskId);
    for (const modelEntry of fs.readdirSync(taskDir, { withFileTypes: true })) {
      if (!modelEntry.isDirectory() || SKIP_DIRS.has(modelEntry.name)) continue;
      const modelSlug = modelEntry.name;
      if (!MODEL_ID_RE.test(modelSlug)) {
        throw new Error(`Unexpected model slug: "${modelSlug}"`);
      }

      const modelDir = path.join(taskDir, modelSlug);
      for (const name of fs.readdirSync(modelDir).sort()) {
        const match = name.match(RUN_RE);
        if (!match) continue;
        const runNum = match[1];
        const runId = `run-${runNum}`;
        const circuitPath = path.join(taskDir, "circuits", modelSlug, `${runId}.spi`);
        if (!fs.existsSync(circuitPath)) {
          throw new Error(`Missing circuit for ${taskId}/${modelSlug}/${runId}`);
        }
        const resultPath = path.join(taskDir, "results", modelSlug, `${runId}.json`);
        runs.push({
          taskId,
          modelSlug,
          runId,
          rollout: `R${runNum}`,
          jsonlPath: path.join(modelDir, name),
          circuitPath,
          resultPath: fs.existsSync(resultPath) ? resultPath : null,
        });
      }
    }
  }
  if (runs.length === 0) {
    throw new Error("No run-*.jsonl files found under trajectories/adopted/.");
  }
  return runs;
}

/** Discover the self-contained run packages used by versioned benchmarks. */
export function discoverPackagedAdoptedRuns(adoptedDir, taskPackageResolver) {
  const runs = [];
  if (!fs.existsSync(adoptedDir)) return runs;
  for (const taskEntry of fs.readdirSync(adoptedDir, { withFileTypes: true })) {
    if (!taskEntry.isDirectory()) continue;
    const taskId = taskEntry.name;
    if (!TASK_ID_RE.test(taskId)) throw new Error(`Unexpected task id: "${taskId}"`);
    const packageDir = typeof taskPackageResolver === "function"
      ? taskPackageResolver(taskId)
      : path.join(taskPackageResolver, taskId);
    if (!fs.existsSync(path.join(packageDir, "task.toml"))) {
      throw new Error(`Adopted task "${taskId}" has no registered task package`);
    }

    const taskDir = path.join(adoptedDir, taskId);
    for (const modelEntry of fs.readdirSync(taskDir, { withFileTypes: true })) {
      if (!modelEntry.isDirectory()) continue;
      const modelSlug = modelEntry.name;
      if (!MODEL_ID_RE.test(modelSlug)) {
        throw new Error(`Unexpected model slug: "${modelSlug}"`);
      }

      const modelDir = path.join(taskDir, modelSlug);
      for (const runEntry of fs.readdirSync(modelDir, { withFileTypes: true })) {
        if (!runEntry.isDirectory()) continue;
        const match = runEntry.name.match(RUN_DIR_RE);
        if (!match) throw new Error(`Unexpected run directory: "${runEntry.name}"`);
        const runDir = path.join(modelDir, runEntry.name);
        const jsonlPath = path.join(runDir, "trajectory.jsonl");
        const circuitPath = path.join(runDir, "circuit.spi");
        const resultPath = path.join(runDir, "result.json");
        for (const required of [jsonlPath, circuitPath, resultPath]) {
          if (!fs.existsSync(required)) throw new Error(`Missing adopted artifact: ${required}`);
        }
        runs.push({
          taskId,
          modelSlug,
          runId: runEntry.name,
          rollout: `R${match[1]}`,
          jsonlPath,
          circuitPath,
          resultPath,
          ctrfPath: path.join(runDir, "verifier", "new-ctrf.json"),
        });
      }
    }
  }
  return runs;
}

/** Completed rollout metrics keyed by task/model/rollout. */
export function loadCompletedMetrics(metricsCsv) {
  const map = new Map();
  if (!fs.existsSync(metricsCsv)) return map;
  const text = fs.readFileSync(metricsCsv, "utf8").trim();
  if (!text) return map;
  const lines = text.split("\n");
  const header = lines[0].split(",");
  const col = Object.fromEntries(header.map((h, i) => [h, i]));
  for (const line of lines.slice(1)) {
    const cells = line.split(",");
    if (cells[col.status] !== "completed") continue;
    const key = runKey(cells[col.task_slug], cells[col.model_slug], cells[col.rollout]);
    map.set(key, Object.fromEntries(header.map((h, i) => [h, cells[i] ?? ""])));
  }
  return map;
}

/** Website-facing model labels keyed only by stable result slug. */
export function loadModelMetadata(metricsCsv) {
  const map = new Map();
  for (const metric of loadCompletedMetrics(metricsCsv).values()) {
    if (map.has(metric.model_slug)) continue;
    map.set(metric.model_slug, {
      model: metric.model_web || metric.model_slug,
      effort: metric.thinking_effort_web || "",
    });
  }
  return map;
}

export function runKey(taskId, modelSlug, rollout) {
  return `${taskId}\0${modelSlug}\0${rollout}`;
}

/** True only for Wrangler's explicit object-not-found error. */
export function isMissingR2ObjectError(error) {
  const output = [error?.message, error?.stdout, error?.stderr]
    .filter(Boolean)
    .join("\n");
  return /specified key does not exist|object (?:was )?not found/i.test(output);
}
