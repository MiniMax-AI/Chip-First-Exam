export interface FigureRow {
  figure_id: string;
  series_id: string;
  series_label: string;
  series_order: number;
  elapsed_hours: string;
  full_passes: number;
  fixed_denominator: number;
  binary_pass_rate: string;
  stale_from_pending_count: number;
}

export interface FigureDefinition {
  id: string;
  kind: "bar" | "line";
  title: string;
  subtitle: string;
  rows: FigureRow[];
}

export const PAPER_SKILL_7_SERIES = "deepseek-v4-pro-circuit-knowledge";

// Card text on the website. Subtitles do not repeat names the legend already lists, and
// each fits in two lines of the fixed card header.
const CARD_TEXT: Record<string, { title: string; subtitle: string }> = {
  "model-timecourse-6h": {
    title: "Test-Time Scaling",
    subtitle: "Eight configurations over six hours. Fixed denominator: 150 per model.",
  },
  "harness-timecourse-6h": {
    title: "Harness",
    subtitle: "Five harnesses over six hours. Fixed denominator: 50 per harness.",
  },
  "effort-timecourse-6h": {
    title: "Thinking Effort",
    subtitle: "Five thinking-effort levels over six hours. Fixed denominator: 50 per level.",
  },
  "skill-knowledge-format-timecourse-6h": {
    title: "Distilled Design Experience (Skills 1–3)",
    subtitle: "deepseek-v4-pro-0813 on 20 held-out tasks over six hours. Fixed denominator: 60 per series.",
  },
  "skill-version-timecourse-6h": {
    title: "General Instructions (Skills 4–7)",
    subtitle: "deepseek-v4-pro-0813 on all 50 tasks over six hours. Fixed denominator: 150 per series.",
  },
  "reference-topology-skill-timecourse-6h": {
    title: "Exact Reference Topology (Skill 8)",
    subtitle: "Task-matched blueprints on all 50 tasks over six hours. Fixed denominator: 150 per series.",
  },
};

// Legend labels: the model with its effort, and for the harness study the harness and the
// version it ran (paper Appendix, agent harness versions).
const SERIES_LABELS: Record<string, string> = {
  "harness-timecourse-6h/gpt-5-6-sol-max": "gpt-5-6-sol [max] + Codex 0.144.1",
  "harness-timecourse-6h/gpt-5-6-sol-max-209326-kimi-code-6h": "gpt-5-6-sol [max] + Kimi Code 0.32.0",
  "harness-timecourse-6h/gpt-5-6-sol-max-209326-mcode-6h": "gpt-5-6-sol [max] + MCode 0.2.20",
  "harness-timecourse-6h/gpt-5-6-sol-max-209326-opencode-6h": "gpt-5-6-sol [max] + OpenCode 1.18.18",
  "harness-timecourse-6h/gpt-5-6-sol-max-209326-pi-6h": "gpt-5-6-sol [max] + Pi 0.80.7",
  "effort-timecourse-6h/gpt-5-6-sol-max": "gpt-5-6-sol [max]",
  "effort-timecourse-6h/gpt-5-6-sol-xhigh": "gpt-5-6-sol [xhigh]",
  "effort-timecourse-6h/gpt-5-6-sol-high": "gpt-5-6-sol [high]",
  "effort-timecourse-6h/gpt-5-6-sol-medium": "gpt-5-6-sol [medium]",
  "effort-timecourse-6h/gpt-5-6-sol-low": "gpt-5-6-sol [low]",
};

// The effort card shows the five settings of the paper's effort study.
const HIDDEN_SERIES = new Set(["effort-timecourse-6h/gpt-5-6-sol-none"]);

function presentCard(figure: FigureDefinition): FigureDefinition {
  const rows = figure.rows
    .filter((row) => !HIDDEN_SERIES.has(`${figure.id}/${row.series_id}`))
    .map((row) => {
      const label = SERIES_LABELS[`${figure.id}/${row.series_id}`];
      return label ? { ...row, series_label: label } : row;
    });
  return { ...figure, ...(CARD_TEXT[figure.id] ?? {}), rows };
}

// Presentation only: paper Skills 4–6 are Design V1–V3; Skill 7 is the
// circuit-knowledge package historically called website Design V4.
export function groupPaperSkillFigures(figures: FigureDefinition[]): FigureDefinition[] {
  const versions = figures.find((figure) => figure.id === "skill-version-timecourse-6h");
  const knowledge = figures.find((figure) => figure.id === "skill-circuit-knowledge-timecourse-6h");
  if (!versions || !knowledge) throw new Error("The Skill comparison is missing a source curve.");
  const baseline = versions.rows.filter((row) => row.series_id === "deepseek-v4-pro");
  const sourceBaseline = knowledge.rows.filter((row) => row.series_id === "deepseek-v4-pro");
  const v4 = knowledge.rows.filter((row) => row.series_id === PAPER_SKILL_7_SERIES);
  const times = new Set(baseline.map((row) => Number(row.elapsed_hours)));
  if (!times.size || baseline.length !== times.size || sourceBaseline.length !== times.size || v4.length !== times.size
    || [...versions.rows, ...knowledge.rows].some((row) => row.fixed_denominator !== 150)) {
    throw new Error("Paper Skills 4–7 must share a complete 150-run time grid.");
  }
  const sourceByTime = new Map(sourceBaseline.map((row) => [Number(row.elapsed_hours), row]));
  if (sourceByTime.size !== times.size || new Set(v4.map((row) => Number(row.elapsed_hours))).size !== times.size
    || v4.some((row) => !times.has(Number(row.elapsed_hours)))
    || baseline.some((row) => {
      const other = sourceByTime.get(Number(row.elapsed_hours));
      return !other || other.full_passes !== row.full_passes
        || Number(other.binary_pass_rate) !== Number(row.binary_pass_rate);
    })) {
    throw new Error("The Skill 7 source does not match the no-Skill baseline.");
  }
  return figures.filter((figure) => figure !== knowledge).map((figure) => figure === versions ? {
    ...versions,
    rows: [...versions.rows.filter((row) => row.series_id !== PAPER_SKILL_7_SERIES), ...v4.map((row) => ({
      ...row,
      figure_id: versions.id,
      series_label: "deepseek-v4-pro-0813 [max] + Skill 7 (Circuit Knowledge)",
      series_order: 5,
    }))],
  } : figure).map(presentCard);
}
