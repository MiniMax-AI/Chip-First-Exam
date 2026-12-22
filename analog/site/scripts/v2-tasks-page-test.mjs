import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";
import { taskReferenceChecks } from "./task-reference-checks.mjs";

const site = path.resolve(import.meta.dirname, "..");
const temporary = fs.mkdtempSync(path.join(os.tmpdir(), "v2-tasks-page-"));

try {
  await build({
    stdin: {
      resolveDir: site,
      loader: "tsx",
      contents: `
        import { createElement } from "react";
        import { renderToStaticMarkup } from "react-dom/server";
        import { LocaleProvider } from "./src/lib/i18n";
        import TasksPage, { displayV2Title, v2VerificationMode, matchesTask, orderTasks } from "./src/components/TasksPage";
        import { taskSequence } from "./src/lib/taskNavigation";
        import TaskSchematic, { WITHDRAWN_V2_SCHEMATICS } from "./src/components/TaskSchematic";

        export { createElement, renderToStaticMarkup, LocaleProvider, TasksPage, displayV2Title, v2VerificationMode, matchesTask, orderTasks, taskSequence, TaskSchematic, WITHDRAWN_V2_SCHEMATICS };
      `,
    },
    outfile: path.join(temporary, "bundle.mjs"),
    bundle: true,
    define: { __TASK_REFERENCE_CHECKS__: JSON.stringify(taskReferenceChecks()) },
    platform: "node",
    format: "esm",
    jsx: "automatic",
    alias: { "react-dom/server": "react-dom/server.browser" },
  });

  const mod = await import(pathToFileURL(path.join(temporary, "bundle.mjs")).href);

  assert.equal(
    mod.displayV2Title("Design a Half-Bridge Class-D Power Amplifier"),
    "Half-Bridge Class-D Power Amplifier",
  );
  assert.equal(
    mod.displayV2Title("Design an All-NMOS Half-Bridge Bootstrap High-Side Gate Driver"),
    "All-NMOS Half-Bridge Bootstrap High-Side Gate Driver",
  );
  assert.equal(
    mod.displayV2Title("Design a constant-gain source-degenerated GM-R amplifier"),
    "Constant-gain source-degenerated GM-R amplifier",
  );

  assert.equal(
    mod.v2VerificationMode({
      id: "sky130-ldo-ota5-robust-pvt-mc",
      keywords: ["analog", "sky130", "pvt", "monte-carlo"],
    }),
    "pvt-mc",
  );
  assert.equal(
    mod.v2VerificationMode({
      id: "sky130-bootstrap-driver-pt",
      keywords: ["analog", "sky130"],
    }),
    "pvt",
  );
  assert.equal(
    mod.v2VerificationMode({
      id: "sky130-class-d-halfbridge-eff95-tt",
      keywords: ["analog", "sky130", "tt"],
    }),
    "nominal",
  );

  const sampleTasks = [
    {
      id: "sky130-class-d-halfbridge-eff95-tt",
      title: "Design a Half-Bridge Class-D Power Amplifier",
      description: "Implement a half-bridge class-D power amplifier.",
      category: "power-references",
      keywords: ["analog", "ngspice", "sky130", "tt"],
      authors: ["Quanrong Zhuang"],
      trials: { passed: 82, total: 99 },
      models: 33,
      reference: { status: "passed", durationSeconds: 216.3 },
    },
    {
      id: "sky130-ldo-ota5-robust-pvt-mc",
      title: "Design a Robust PMOS-Pass LDO Across PVT and Mismatch",
      description: "Implement a PMOS-pass LDO across PVT and Monte Carlo mismatch.",
      category: "power-references",
      keywords: ["analog", "ngspice", "sky130", "pvt", "monte-carlo"],
      authors: ["Token Zhang"],
      trials: { passed: 45, total: 99 },
      models: 33,
      reference: { status: "passed", durationSeconds: 42.1 },
    },
  ];

  const catalog = JSON.parse(fs.readFileSync(path.join(site, "public/data/2608/tasks/index.json"), "utf8")).tasks;
  const adc = catalog.filter((task) => mod.matchesTask(task, "  AdC  "));
  // A space between "load" and "current" must not create a false ADC match.
  assert.deepEqual(adc.map((task) => task.id), catalog.filter((task) => task.keywords.includes("adc")).map((task) => task.id));
  assert.equal(mod.matchesTask(sampleTasks[0], "power references"), true);
  assert.equal(mod.matchesTask(sampleTasks[1], "PVT+MC"), true);
  assert.equal(mod.matchesTask(sampleTasks[0], "sky130-class-d-halfbridge-eff95-tt"), true);
  assert.equal(mod.matchesTask({ ...sampleTasks[0], title: "Op-Amp" }, "运放"), true);
  const rankFixture = [
    { trials: { passed: 2, total: 3 } },
    { trials: { passed: 0, total: 0 } },
    { trials: { passed: 1, total: 1 } },
    { trials: { passed: 4, total: 6 } },
  ];
  const [a, missing, b, tied] = rankFixture;
  assert.deepEqual(mod.orderTasks(rankFixture, "asc"), [a, tied, b, missing]);
  assert.deepEqual(mod.orderTasks(rankFixture, "desc"), [b, a, tied, missing]);
  assert.deepEqual(mod.orderTasks(rankFixture, "original"), [a, missing, b, tied]);

  // Details follow the visible rows, even when entered from a distribution bin.
  const filtered = mod.orderTasks(adc, "desc");
  const ids = filtered.map((entry) => entry.id);
  assert.ok(ids.length > 1 && ids.length < catalog.length);
  assert.deepEqual(mod.taskSequence(catalog, ids[1], ids), filtered);
  assert.deepEqual(mod.taskSequence(catalog, ids[0], [ids[0]]), [filtered[0]]);
  assert.deepEqual(mod.taskSequence(catalog, ids[0], ["missing", ...ids]), filtered);
  assert.equal(mod.taskSequence(catalog, ids[0]), catalog);
  assert.equal(mod.taskSequence(catalog, ids[0], [ids[1]]), catalog);

  const store = new Map();
  globalThis.localStorage = {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => void store.set(k, String(v)),
  };
  globalThis.__PRELOADED__ = {
    "/data/2608/tasks/index.json": { version: "2608", tasks: sampleTasks },
  };

  const renderList = () => mod.renderToStaticMarkup(
    mod.createElement(
      mod.LocaleProvider,
      null,
      mod.createElement(mod.TasksPage, {
        edition: "2608",
        tasksPath: "/tasks",
      }),
    ),
  );
  store.set("locale", "en");
  globalThis.location = { search: "?lang=zh" };
  const shared = renderList();
  assert.match(shared, /电路任务库/);
  assert.ok(shared.includes(`href="/tasks/${sampleTasks[0].id}?lang=zh"`));
  assert.equal(store.get("locale"), "en");
  globalThis.location.search = "";
  const listHtml = renderList();
  for (const task of sampleTasks) {
    assert.equal(listHtml.split(`href="/tasks/${task.id}?lang=en"`).length - 1, 2);
  }
  assert.match(listHtml, /hero-title/);
  assert.match(listHtml, /Chip First Exam · Analog 2608/);
  assert.match(listHtml, /aria-expanded="true" aria-controls="task-charts"/);
  assert.match(listHtml, /Task pass-rate distribution/);
  assert.match(listHtml, /aria-label="Search tasks"/);
  assert.match(listHtml, /All categories/);
  assert.match(listHtml, /All conditions/);
  assert.match(listHtml, /Original order/);
  assert.match(listHtml, />Reset</);
  assert.ok(listHtml.indexOf("catalog-charts") < listHtml.indexOf("catalog-list"));
  assert.match(listHtml, /Half-Bridge Class-D Power Amplifier/);
  assert.match(listHtml, />Sky130 <span>2</);
  assert.match(listHtml, />ngspice <span>2</);
  assert.match(listHtml, />PVT\+MC</);
  assert.match(listHtml, />Circuit Tasks</);
  assert.match(listHtml, />2 tasks</);
  assert.match(listHtml, />1 multi-corner</);
  assert.match(listHtml, />1 with Monte Carlo</);
  assert.match(listHtml, />Mean pass rate 64\.1%</);
  assert.match(listHtml, /Ref\. checks <\/span>5<\/span>/);
  assert.match(listHtml, />82 \/ 99</);
  assert.match(listHtml, /82\.8%/);
  assert.match(listHtml, /Quanrong Zhuang/);
  assert.match(listHtml, /Implement a half-bridge class-D power amplifier/);
  assert.match(listHtml, /href="\/tasks\/sky130-class-d-halfbridge-eff95-tt\?lang=en"/);

  assert.ok(mod.WITHDRAWN_V2_SCHEMATICS.has("sky130-fct-residue-amplifier-900msps"));
  assert.equal(
    fs.existsSync(
      path.join(site, "public/schematics/2608/sky130-fct-residue-amplifier-900msps.svg"),
    ),
    false,
  );
  const fctSchematicHtml = mod.renderToStaticMarkup(
    mod.createElement(
      mod.LocaleProvider,
      null,
      mod.createElement(mod.TaskSchematic, {
        id: "sky130-fct-residue-amplifier-900msps",
        title: "FCT Residue Amplifier",
      }),
    ),
  );
  assert.equal(fctSchematicHtml, "");

  console.log("Task catalog summary, reference checks, trial rates and verification helpers verified.");
} finally {
  fs.rmSync(temporary, { recursive: true, force: true });
}
process.exit(0);
