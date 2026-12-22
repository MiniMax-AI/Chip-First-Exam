/**
 * Build-time prerender of "/" and static route shell emitter for GitHub Pages:
 * - Injects SSR markup + preloaded leaderboard JSON into dist/index.html
 * - Writes dist/.nojekyll and dist/404.html (fallback for dynamic /runs/... paths)
 * - Writes HTTP 200 index.html shells for every known route (/tasks, /tasks/<id>,
 *   /models/<id>, /<edition>/..., /changelog, /skills/...) so direct visits and
 *   refreshes return 200 OK on GitHub Pages and static CDNs.
 */
import { existsSync, readFileSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";

const rawBase = process.env.VITE_BASE_PATH?.trim() || "/";
const baseUrl = rawBase.endsWith("/") ? rawBase : `${rawBase}/`;

const outDir = join(import.meta.dirname, ".prerender");
rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

await build({
  entryPoints: [join(import.meta.dirname, "prerender-entry.tsx")],
  bundle: true,
  format: "esm",
  platform: "node",
  outfile: join(outDir, "entry.mjs"),
  logLevel: "silent",
  jsx: "automatic",
  alias: { "react-dom/server": "react-dom/server.browser" },
  define: {
    "process.env.NODE_ENV": JSON.stringify("production"),
    "import.meta.env.BASE_URL": JSON.stringify(baseUrl),
    "import.meta.env.VITE_TRAJECTORY_ORIGIN": JSON.stringify(
      process.env.VITE_TRAJECTORY_ORIGIN ?? "",
    ),
  },
  plugins: [{
    name: "vite-raw",
    setup(b) {
      b.onResolve({ filter: /\?raw$/ }, (args) => ({
        path: join(args.resolveDir, args.path.replace(/\?raw$/, "")),
        namespace: "raw",
      }));
      b.onLoad({ filter: /.*/, namespace: "raw" }, async (args) => ({
        contents: `export default ${JSON.stringify(readFileSync(args.path, "utf8"))}`,
        loader: "js",
      }));
    },
  }],
});

const store = new Map();
globalThis.localStorage = {
  getItem: (k) => store.get(k) ?? null,
  setItem: (k, v) => void store.set(k, String(v)),
};
globalThis.matchMedia = () => ({
  matches: false,
  addEventListener: () => {},
  removeEventListener: () => {},
});
globalThis.location = { pathname: baseUrl, search: "" };
globalThis.window = globalThis;

const { renderHome, EDITIONS, LATEST_EDITION } = await import(
  pathToFileURL(join(outDir, "entry.mjs")).href
);

const siteDir = join(import.meta.dirname, "..");
const distDir = join(siteDir, "dist");
const htmlPath = join(distDir, "index.html");
const template = readFileSync(htmlPath, "utf8");

let rendered, chinese;
try {
  rendered = renderHome();
  globalThis.location.search = "?lang=zh";
  chinese = renderHome().html;
} catch (error) {
  console.warn("Prerender skipped:", error instanceof Error ? error.message : error);
  rmSync(outDir, { recursive: true, force: true });
  process.exit(0);
}

const { html, data, styles } = rendered;

// Prevent Jekyll filtering on GitHub Pages and provide SPA 404 fallback shell.
writeFileSync(join(distDir, ".nojekyll"), "");
writeFileSync(join(distDir, "404.html"), template);
writeFileSync(join(distDir, "csr.html"), template);

// Emit 200-OK route shells for known routes so direct opens/refreshes on GitHub Pages return HTTP 200.
const staticRoutes = new Set([
  "tasks",
  "changelog",
  "skills",
  "skills/design-analog-circuits",
  "skills/design-analog-circuits/v1",
  "skills/design-analog-circuits/v2",
  "skills/design-analog-circuits/v3",
  "skills/design-analog-circuits/v4",
]);

for (const edition of EDITIONS) {
  staticRoutes.add(edition.id);
  staticRoutes.add(`${edition.id}/tasks`);
  const lbPath = join(siteDir, "public/data", edition.id, "leaderboard.json");
  if (existsSync(lbPath)) {
    const lb = JSON.parse(readFileSync(lbPath, "utf8"));
    for (const entry of lb.entries ?? []) {
      staticRoutes.add(`${edition.id}/models/${entry.id}`);
      if (edition.id === LATEST_EDITION.id) staticRoutes.add(`models/${entry.id}`);
    }
  }
  const tasksPath = join(siteDir, "public/data", edition.id, "tasks/index.json");
  if (existsSync(tasksPath)) {
    const idx = JSON.parse(readFileSync(tasksPath, "utf8"));
    for (const task of idx.tasks ?? []) {
      staticRoutes.add(`${edition.id}/tasks/${task.id}`);
      if (edition.id === LATEST_EDITION.id) staticRoutes.add(`tasks/${task.id}`);
    }
  }
}

for (const route of staticRoutes) {
  const target = join(distDir, route, "index.html");
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, template);
}

const dataScript = `<script>window.__PRELOADED__=${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`;
// The two locales share one set of data, styles and assets. Keep English as
// the no-JS fallback and activate the Chinese markup before hydration.
const withRoot = template.replace('<div id="root"></div>', () => `
    <style>html[lang="zh-CN"] #root[data-prerender="en"] { display: none }</style>
    <div id="root" data-prerender="en">${html}</div>
    <template id="home-zh">${chinese}</template>
    <script>
      (() => {
        const zh = document.getElementById("home-zh");
        const root = document.getElementById("root");
        if (document.documentElement.lang === "zh-CN") root.replaceChildren(zh.content);
        root.removeAttribute("data-prerender");
        zh.remove();
      })();
    </script>`);
if (withRoot === template) {
  throw new Error("prerender: <div id=\"root\"></div> marker not found");
}
const output = withRoot.replace("</body>", `${dataScript}</body>`);
if (output === withRoot) {
  throw new Error("prerender: </body> marker not found");
}
writeFileSync(htmlPath, output.replace("</head>", () => `${styles}</head>`));
rmSync(outDir, { recursive: true, force: true });
console.log(
  `Prerendered home page (${html.length} chars) + ${staticRoutes.size} static route shells (base="${baseUrl}")`,
);
process.exit(0);
