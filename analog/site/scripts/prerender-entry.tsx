/** Prerender entry: render <App/> for "/" with the static leaderboard baked in. */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToString } from "react-dom/server";
import { createElement } from "react";
import App from "../src/App";

export function renderHome() {
  const leaderboard = JSON.parse(
    readFileSync(join(process.cwd(), "public/data/leaderboard.json"), "utf8"),
  );
  (globalThis as Record<string, unknown>).__PRELOADED__ = {
    "/data/leaderboard.json": leaderboard,
  };
  return {
    html: renderToString(createElement(App)),
    data: { "/data/leaderboard.json": leaderboard },
  };
}
