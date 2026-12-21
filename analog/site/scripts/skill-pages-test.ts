import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  EXPERIMENT_SKILLS,
  experimentSkillDocumentHref,
  experimentSkillDocumentKey,
  matchExperimentSkillPath,
  resolveExperimentSkillLink,
} from "../src/lib/experimentSkillRoutes.ts";
import { matchDesignSkillPath } from "../src/lib/designSkillRoutes.ts";
import { groupPaperSkillFigures, PAPER_SKILL_7_SERIES } from "../src/lib/skillFigureGrouping.ts";

const root = path.resolve(import.meta.dirname, "../../skills");
assert.deepEqual(matchExperimentSkillPath("/skills"), {});
assert.deepEqual(matchExperimentSkillPath("/skills/"), {});
for (const invalid of ["/skills/unknown", "/skills/../README", "/skills/analog-circuit-knowledge/references/../../README", "/skills/analog-circuit-design-handbook/references/unknown"]) {
  assert.equal(matchExperimentSkillPath(invalid), null);
}
for (const version of ["v1", "v2", "v3", "v4"]) {
  assert.ok(matchDesignSkillPath(`/skills/design-analog-circuits/${version}`));
  assert.equal(matchExperimentSkillPath(`/skills/design-analog-circuits/${version}`), null);
}

let documents = 0;
let links = 0;
for (const skill of EXPERIMENT_SKILLS) {
  const keys = [`${skill.id}/SKILL.md`];
  const references = path.join(root, skill.id, "references");
  if (fs.existsSync(references)) {
    keys.push(...fs.readdirSync(references).filter((file) => file.endsWith(".md")).map((file) => `${skill.id}/references/${file}`));
  }
  const topologies = path.join(root, skill.id, "topologies");
  if (fs.existsSync(topologies)) {
    keys.push(...fs.readdirSync(topologies).map((slug) => `${skill.id}/topologies/${slug}/topology.spi.txt`));
  }
  for (const key of keys) {
    const source = fs.readFileSync(path.join(root, key), "utf8");
    assert.ok(source.length > 100, `${key} must not be an empty viewer`);
    if (!key.endsWith(".spi.txt")) assert.match(source, /^# .+/m);
    const href = experimentSkillDocumentHref(key);
    const route = matchExperimentSkillPath(href);
    assert.ok(route);
    assert.equal(experimentSkillDocumentKey(route), key);
    assert.deepEqual(matchExperimentSkillPath(`${href}/`), route);
    for (const [, link] of source.matchAll(/\[[^\]]*\]\(([^)]+)\)/g)) {
      if (/^(?:[a-z]+:|#)/i.test(link)) continue;
      const resolved = resolveExperimentSkillLink(key, link);
      const target = matchExperimentSkillPath(resolved.split("#")[0]);
      assert.ok(target, `${key}: ${link} should point to a readable page`);
      const targetKey = experimentSkillDocumentKey(target);
      assert.ok(targetKey);
      assert.ok(fs.existsSync(path.join(root, targetKey)));
      links++;
    }
    documents++;
  }
}
assert.ok(documents >= EXPERIMENT_SKILLS.length);
assert.ok(links > 0);
assert.equal(resolveExperimentSkillLink("analog-circuit-knowledge/SKILL.md", "references/topic-index.md#bias"), "/skills/analog-circuit-knowledge/references/topic-index#bias");
assert.equal(resolveExperimentSkillLink("analog-circuit-knowledge/SKILL.md", "#route-the-problem"), "#route-the-problem");
assert.equal(resolveExperimentSkillLink("analog-circuit-knowledge/SKILL.md", "https://example.com"), "https://example.com");
console.log(`Skill pages: ${documents} canonical documents, ${links} reference links, and existing version routes passed.`);

const figureSource = JSON.parse(fs.readFileSync(path.resolve(root, "../reports/2608/figures.json"), "utf8"));
const before = JSON.stringify(figureSource);
const grouped = groupPaperSkillFigures(figureSource.figures);
assert.equal(JSON.stringify(figureSource), before, "Grouping must not mutate raw observations");
assert.equal(grouped.length, figureSource.figures.length - 1);
assert.ok(!grouped.some((figure) => figure.id === "skill-circuit-knowledge-timecourse-6h"));
const versions = grouped.find((figure) => figure.id === "skill-version-timecourse-6h")!;
assert.equal(new Set(versions.rows.map((row) => row.series_id)).size, 5);
assert.equal(versions.rows.length, 5 * 73);
assert.ok(versions.rows.every((row) => row.fixed_denominator === 150));
assert.deepEqual(versions.rows.filter((row) => Number(row.elapsed_hours) === 6).map((row) => row.full_passes).sort((a, b) => a - b), [80, 81, 90, 90, 93]);
const v4Source = figureSource.figures.find((figure: { id: string }) => figure.id === "skill-circuit-knowledge-timecourse-6h");
const v4Original = v4Source.rows.filter((row: { series_id: string }) => row.series_id === PAPER_SKILL_7_SERIES);
assert.deepEqual(versions.rows.filter((row) => row.series_id === PAPER_SKILL_7_SERIES).map(({ figure_id, series_label, series_order, ...score }) => score),
  v4Original.map(({ figure_id, series_label, series_order, ...score }: Record<string, unknown>) => score));
// The site retitles this card; its curves pass through unchanged.
assert.deepEqual(grouped.find((figure) => figure.id === "skill-knowledge-format-timecourse-6h")!.rows,
  figureSource.figures.find((figure: { id: string }) => figure.id === "skill-knowledge-format-timecourse-6h").rows);
const badDenominator = structuredClone(figureSource.figures);
badDenominator.find((figure: { id: string }) => figure.id === v4Source.id).rows[0].fixed_denominator = 60;
assert.throws(() => groupPaperSkillFigures(badDenominator), /150-run/);
const wrongBaseline = structuredClone(figureSource.figures);
wrongBaseline.find((figure: { id: string }) => figure.id === v4Source.id).rows.find((row: { series_id: string }) => row.series_id === "deepseek-v4-pro").full_passes++;
assert.throws(() => groupPaperSkillFigures(wrongBaseline), /baseline/);
assert.throws(() => groupPaperSkillFigures([]), /missing/);
const reference = grouped.find((figure) => figure.id === "reference-topology-skill-timecourse-6h")!;
assert.equal(new Set(reference.rows.map((row) => row.series_id)).size, 4);
assert.ok(reference.rows.every((row) => row.fixed_denominator === 150));
assert.deepEqual(reference.rows.filter((row) => Number(row.elapsed_hours) === 6).map((row) => row.full_passes).sort((a, b) => a - b), [90, 117, 123, 124]);
console.log(`Paper Skills 1–8: ${documents} readable files, ${links} local links; full-suite and reference scores align.`);
