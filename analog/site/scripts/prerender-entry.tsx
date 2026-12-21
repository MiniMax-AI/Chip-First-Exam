/** Prerender entry: render <App/> for "/" with the latest edition's leaderboard baked in. */
import { readFileSync } from "node:fs";
import { join } from "node:path";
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
  return {
    html: renderToString(createElement(App)),
    data: { [url]: leaderboard },
  };
}
