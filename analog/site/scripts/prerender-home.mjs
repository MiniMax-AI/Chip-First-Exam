/**
 * Build-time prerender of the home page. Bundles the app for Node with
 * esbuild, stubs the browser globals the components touch during render,
 * renders "/" with public/data/leaderboard.json baked in, writes the pristine
 * SPA fallback shell to dist/404.html (and dist/csr.html), and injects the
 * prerendered markup + preloaded JSON into dist/index.html.
 */
import { readFileSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";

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

// Browser globals the component tree touches at render time.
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
globalThis.location = { pathname: "/", search: "" };
globalThis.window = globalThis;

const { renderHome } = await import(pathToFileURL(join(outDir, "entry.mjs")).href);

const distDir = join(import.meta.dirname, "../dist");
const htmlPath = join(distDir, "index.html");
const template = readFileSync(htmlPath, "utf8");

let rendered;
try {
  rendered = renderHome();
} catch (error) {
  console.warn("Prerender skipped:", error instanceof Error ? error.message : error);
  rmSync(outDir, { recursive: true, force: true });
  process.exit(0);
}

const { html, data } = rendered;
// Pristine SPA shell for deep links on static hosts (404.html / csr.html).
writeFileSync(join(distDir, "404.html"), template);
writeFileSync(join(distDir, "csr.html"), template);
const dataScript = `<script>window.__PRELOADED__=${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`;
const withRoot = template.replace('<div id="root"></div>', `<div id="root">${html}</div>`);
if (withRoot === template) {
  throw new Error("prerender: <div id=\"root\"></div> marker not found");
}
const output = withRoot.replace("</body>", `${dataScript}</body>`);
if (output === withRoot) {
  throw new Error("prerender: </body> marker not found");
}
writeFileSync(htmlPath, output);
rmSync(outDir, { recursive: true, force: true });
console.log("Prerendered home page:", html.length, "chars of HTML");
process.exit(0);
