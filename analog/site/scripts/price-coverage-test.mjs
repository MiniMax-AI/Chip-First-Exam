#!/usr/bin/env node

/**
 * Fail publication when a model present in a public rollout table has no
 * token-price entry. New models must add their current USD/M-token rates to
 * shared/prices.ts before they can reach the leaderboard.
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SITE_DIR = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const REPO_DIR = path.dirname(SITE_DIR);

function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    const next = text[i + 1];
    if (quoted) {
      if (char === '"' && next === '"') {
        cell += '"';
        i += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        cell += char;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === ",") {
      row.push(cell);
      cell = "";
    } else if (char === "\n") {
      row.push(cell.replace(/\r$/, ""));
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += char;
    }
  }
  if (cell !== "" || row.length > 0) {
    row.push(cell.replace(/\r$/, ""));
    rows.push(row);
  }
  return rows;
}

function loadPriceKeys() {
  const source = fs.readFileSync(path.join(SITE_DIR, "shared/prices.ts"), "utf8");
  return new Set([...source.matchAll(
    /"([^"\\]+)":\s*\{\s*input:\s*([0-9.eE+-]+),\s*cachedInput:\s*([0-9.eE+-]+),\s*output:\s*([0-9.eE+-]+)/g,
  )].map((match) => match[1]));
}

function checkPrices(priceKeys) {
  const reportsRoot = path.join(REPO_DIR, "reports");
  const editions = fs
    .readdirSync(reportsRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && /^[0-9]{4}$/.test(entry.name))
    .map((entry) => entry.name)
    .sort();
  assert.ok(editions.length > 0, "Expected at least one YYMM edition under reports/");

  for (const edition of editions) {
    const csvPath = path.join(reportsRoot, edition, "rollout_metrics.csv");
    const rows = parseCsv(fs.readFileSync(csvPath, "utf8"));
    const header = rows.shift();
    const columns = Object.fromEntries(header.map((name, index) => [name, index]));
    const models = new Map();
    for (const row of rows) {
      const modelSlug = row[columns.model_slug];
      const modelWeb = row[columns.model_web];
      if (modelSlug && !models.has(modelSlug)) models.set(modelSlug, modelWeb || modelSlug);
    }
    const missing = [...models.entries()]
      .filter(([slug, modelWeb]) => !priceKeys.has(modelWeb) && !priceKeys.has(slug))
      .map(([slug, modelWeb]) => `${slug} (${modelWeb})`);
    assert.deepEqual(
      missing,
      [],
      `${edition}: Public models missing token prices: ${missing.join(", ")}`,
    );
    console.log(`${edition}: ${models.size} public model slugs have token prices.`);
  }
}

const priceKeys = loadPriceKeys();
checkPrices(priceKeys);
