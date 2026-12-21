import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";

const site = path.resolve(import.meta.dirname, "..");
const temporary = fs.mkdtempSync(path.join(os.tmpdir(), "frontier-label-order-"));

try {
  await build({
    stdin: {
      resolveDir: site,
      loader: "tsx",
      contents: `
        import { createElement } from "react";
        import { renderToStaticMarkup } from "react-dom/server";
        import { aggregateLeaderboard } from "./shared/aggregate";
        import { LocaleProvider } from "./src/lib/i18n";
        import ScatterSection from "./src/components/ScatterSection";

        export function renderScatter(csv: string, narrow: boolean) {
          const store = new Map<string, string>();
          (globalThis as Record<string, unknown>).localStorage = {
            getItem: (k: string) => store.get(k) ?? null,
            setItem: (k: string, v: string) => void store.set(k, String(v)),
          };
          (globalThis as Record<string, unknown>).matchMedia = () => ({
            matches: narrow,
            addEventListener: () => {},
            removeEventListener: () => {},
          });
          (globalThis as Record<string, unknown>).location = { pathname: "/", search: "" };
          (globalThis as Record<string, unknown>).window = globalThis;

          const lb = aggregateLeaderboard(csv, "2026-12-17");
          const html = renderToStaticMarkup(
            createElement(
              LocaleProvider,
              null,
              createElement(ScatterSection, {
                entries: lb.entries,
                visibleIds: null,
                onVisibleIdsChange: () => {},
                hiddenVendors: new Set(),
                onHiddenVendorsChange: () => {},
                activeId: null,
                onActivate: () => {},
                onClear: () => {},
              }),
            ),
          );
          return { html, entries: lb.entries };
        }
      `,
    },
    outfile: path.join(temporary, "render-scatter.mjs"),
    bundle: true,
    platform: "node",
    format: "esm",
    jsx: "automatic",
    alias: { "react-dom/server": "react-dom/server.browser" },
  });

  const { renderScatter } = await import(
    pathToFileURL(path.join(temporary, "render-scatter.mjs")).href
  );
  const csv = fs.readFileSync(
    path.join(site, "../reports/2608/rollout_metrics.csv"),
    "utf8",
  );

  for (const narrow of [false, true]) {
    const { html, entries } = renderScatter(csv, narrow);
    const byId = new Map(entries.map((e) => [e.id, e]));
    const rendered = new Map();
    const dotRegex = /<g data-model-id="([^"]+)"[^>]*>([\s\S]*?)<\/g>/g;
    let match;
    while ((match = dotRegex.exec(html)) !== null) {
      const id = match[1];
      const inner = match[2];
      const textMatch = inner.match(/<text x="([^"]+)" y="([^"]+)"[^>]*>([^<]+)<\/text>/);
      const circleMatch = inner.match(/<circle cx="([^"]+)" cy="([^"]+)"/);
      if (textMatch && circleMatch) {
        rendered.set(id, {
          id,
          score: byId.get(id)?.passAt1 ?? 0,
          dotX: Number(circleMatch[1]),
          dotY: Number(circleMatch[2]),
          textX: Number(textMatch[1]),
          textY: Number(textMatch[2]),
          label: textMatch[3],
        });
      }
    }

    const kimi = rendered.get("kimi-k3-1-pro-20261026-max");
    const minimax = rendered.get("minimax-m4-20261130-max");
    assert.ok(kimi, "expected kimi-k3.1-pro frontier label to render");
    assert.ok(minimax, "expected minimax-m4 frontier label to render");
    assert.ok(minimax.score > kimi.score, "minimax-m4 has a higher score than kimi-k3.1-pro");
    assert.ok(
      minimax.textY < kimi.textY,
      `expected minimax-m4 label (${minimax.textY}) to render higher on screen than kimi-k3.1-pro (${kimi.textY}) (narrow=${narrow})`,
    );
    if (!narrow) {
      assert.ok(
        minimax.textY < minimax.dotY,
        `expected desktop minimax-m4 label (${minimax.textY}) above its dot (${minimax.dotY})`,
      );
      assert.ok(
        kimi.textY > kimi.dotY,
        `expected desktop kimi-k3.1-pro label (${kimi.textY}) below its dot (${kimi.dotY})`,
      );
    }

    const openTrack = [
      "mimo-v2-5-pro",
      "kimi-k3-1m",
      "kimi-k3-1-pro-20261026-max",
      "minimax-m4-20261130-max",
    ].map((id) => rendered.get(id));
    for (let i = 1; i < openTrack.length; i++) {
      assert.ok(openTrack[i - 1] && openTrack[i]);
      assert.ok(
        openTrack[i].textY < openTrack[i - 1].textY,
        `expected ${openTrack[i].id} label (${openTrack[i].textY}) higher than ${openTrack[i - 1].id} (${openTrack[i - 1].textY}) (narrow=${narrow})`,
      );
    }
  }

  console.log("Frontier timeline labels preserve vertical score ordering (minimax-m4 above kimi-k3.1-pro).");
} finally {
  fs.rmSync(temporary, { recursive: true, force: true });
}
process.exit(0);
