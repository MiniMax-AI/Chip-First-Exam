import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";

const site = path.resolve(import.meta.dirname, "..");
const temporary = fs.mkdtempSync(path.join(os.tmpdir(), "model-filter-groups-"));

try {
  await build({
    stdin: {
      resolveDir: site,
      loader: "tsx",
      contents: `
        import { createElement } from "react";
        import { renderToStaticMarkup } from "react-dom/server";
        import { aggregateLeaderboard } from "./shared/aggregate";
        import { isOpenWeightModel } from "./src/lib/format";
        import { LocaleProvider } from "./src/lib/i18n";
        import ModelFilter from "./src/components/ModelFilter";

        export { aggregateLeaderboard, isOpenWeightModel, createElement, renderToStaticMarkup, LocaleProvider, ModelFilter };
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
  const v2Csv = fs.readFileSync(
    path.join(site, "../reports/2608/rollout_metrics.csv"),
    "utf8",
  );

  const v2 = mod.aggregateLeaderboard(v2Csv, "2026-12-17").entries;

  const v2Open = new Set(v2.filter(mod.isOpenWeightModel).map((e) => e.id));
  const v2Closed = new Set(v2.filter((e) => !mod.isOpenWeightModel(e)).map((e) => e.id));
  assert.equal(v2Open.size, 19);
  assert.equal(v2Closed.size, 14);
  assert.equal(v2Open.size + v2Closed.size, v2.length);

  const store = new Map();
  globalThis.localStorage = {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => void store.set(k, String(v)),
  };

  const htmlOpen = mod.renderToStaticMarkup(
    mod.createElement(
      mod.LocaleProvider,
      null,
      mod.createElement(mod.ModelFilter, {
        entries: v2,
        selected: v2Open,
        onChange: () => {},
      }),
    ),
  );
  assert.match(htmlOpen, /Models 19\/33/);
  assert.match(htmlOpen, /data-model-active-badge="open"/);
  assert.match(htmlOpen, />Open-weight</);

  const htmlClosed = mod.renderToStaticMarkup(
    mod.createElement(
      mod.LocaleProvider,
      null,
      mod.createElement(mod.ModelFilter, {
        entries: v2,
        selected: v2Closed,
        onChange: () => {},
      }),
    ),
  );
  assert.match(htmlClosed, /Models 14\/33/);
  assert.match(htmlClosed, /data-model-active-badge="closed"/);
  assert.match(htmlClosed, />Closed</);

  const htmlAll = mod.renderToStaticMarkup(
    mod.createElement(
      mod.LocaleProvider,
      null,
      mod.createElement(mod.ModelFilter, {
        entries: v2,
        selected: null,
        onChange: () => {},
      }),
    ),
  );
  assert.match(htmlAll, /Models 33\/33/);
  assert.doesNotMatch(htmlAll, /data-model-active-badge=/);

  const source = fs.readFileSync(path.join(site, "src/components/ModelFilter.tsx"), "utf8");
  assert.match(source, /data-model-group="open"/);
  assert.match(source, /data-model-group="closed"/);
  assert.match(source, /selectWeightGroup\("open"\)/);
  assert.match(source, /selectWeightGroup\("closed"\)/);

  console.log("ModelFilter open-weight (19/33) and closed (14/33) quick-select presets verified.");
} finally {
  fs.rmSync(temporary, { recursive: true, force: true });
}
process.exit(0);
