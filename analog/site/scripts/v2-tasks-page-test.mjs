import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";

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
        import TasksPage, { displayV2Title, v2VerificationMode } from "./src/components/TasksPage";
        import TaskSchematic, { WITHDRAWN_V2_SCHEMATICS } from "./src/components/TaskSchematic";

        export { createElement, renderToStaticMarkup, LocaleProvider, TasksPage, displayV2Title, v2VerificationMode, TaskSchematic, WITHDRAWN_V2_SCHEMATICS };
      `,
    },
    outfile: path.join(temporary, "bundle.mjs"),
    bundle: true,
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

  const store = new Map();
  globalThis.localStorage = {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => void store.set(k, String(v)),
  };
  globalThis.__PRELOADED__ = {
    "/data/tasks/index.json": { version: "2608", tasks: sampleTasks },
  };

  const listHtml = mod.renderToStaticMarkup(
    mod.createElement(
      mod.LocaleProvider,
      null,
      mod.createElement(mod.TasksPage, {
        tasksPath: "/tasks",
        dataUrl: "/data/tasks/index.json",
      }),
    ),
  );
  assert.match(listHtml, /hero-title/);
  assert.match(listHtml, /Chip First Exam · Analog 2608/);
  assert.match(listHtml, /role="tablist"/);
  assert.match(listHtml, />List</);
  assert.match(listHtml, />Stats</);
  assert.match(listHtml, /Half-Bridge Class-D Power Amplifier/);
  assert.match(listHtml, />Sky130</);
  assert.match(listHtml, />ngspice</);
  assert.match(listHtml, />PVT\+MC</);
  assert.match(listHtml, /82\/99 pass/);

  assert.ok(mod.WITHDRAWN_V2_SCHEMATICS.has("sky130-fct-residue-amplifier-900msps"));
  assert.equal(
    fs.existsSync(
      path.join(site, "public/schematics/sky130-fct-residue-amplifier-900msps.svg"),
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

  console.log("V2 catalog page V3-style layout, badges, and verification helpers verified.");
} finally {
  fs.rmSync(temporary, { recursive: true, force: true });
}
process.exit(0);
