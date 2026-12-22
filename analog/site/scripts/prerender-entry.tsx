/** Prerender entry: render <App/> for "/" with the latest edition's leaderboard baked in. */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createCache, extractStyle, StyleProvider } from "@ant-design/cssinjs";
import { renderToString } from "react-dom/server";
import { createElement } from "react";
import App from "../src/App";
import { EDITIONS, LATEST_EDITION, leaderboardDataUrl } from "../src/lib/editions";

export { EDITIONS, LATEST_EDITION };

export function renderHome() {
  const url = leaderboardDataUrl(LATEST_EDITION.id);
  const leaderboard = JSON.parse(
    readFileSync(
      join(process.cwd(), `public/data/${LATEST_EDITION.id}/leaderboard.json`),
      "utf8",
    ),
  );
  (globalThis as Record<string, unknown>).__PRELOADED__ = {
    [url]: leaderboard,
  };
  const cache = createCache();
  const html = renderToString(createElement(StyleProvider, { cache }, createElement(App)));
  return {
    html,
    styles: extractStyle(cache),
    data: { [url]: leaderboard },
  };
}
