import { useMemo, useState } from "react";
import { withBase } from "../lib/basePath";
import { figuresDataUrl, LATEST_EDITION } from "../lib/editions";
import { useJson } from "../lib/useData";
import { useChartSize } from "../lib/useChartSize";
import SectionHeading from "./SectionHeading";
import { groupPaperSkillFigures, type FigureDefinition } from "../lib/skillFigureGrouping";

interface FigurePayload {
  schema_version: number;
  metric: { id: string; definition: string };
  figures: FigureDefinition[];
}

const COLORS = ["#41e3a5", "#5f8fe8", "#f0b45c", "#b99cf5", "#f27d8a", "#5fd4d0"];
const SOL_MAX_SERIES_ID = "gpt-5-6-sol-max";
// The paper's order: test-time scaling, thinking effort, harness, then the Skill studies.
const TIMECOURSE_FIGURE_IDS = [
  "model-timecourse-6h",
  "effort-timecourse-6h",
  "harness-timecourse-6h",
  "skill-knowledge-format-timecourse-6h",
  "skill-version-timecourse-6h",
  "reference-topology-skill-timecourse-6h",
] as const;
const SERIES_STYLE: Record<string, { color: string; dash?: string }> = {
  "gpt-5-6-sol-max": { color: "#41e3a5" },
  "gpt-5-6-terra-max": { color: "#5f8fe8" },
  "gpt-5-6-luna-max": { color: "#f0b45c" },
  "deepseek-v4-pro": { color: "#6047ad" },
  "deepseek-v4-flash-0731": { color: "#b23b58" },
  "doubao-seed-evolving": { color: "#5fd4d0" },
  "doubao-seed-2-1-pro": { color: "#e079c5" },
  "glm-5-2": { color: "#a8c95f" },
  "deepseek-v4-pro-design-skill": { color: "#6047ad", dash: "8 4" },
  "deepseek-v4-pro-design-skill-v2": { color: "#2f6fc3", dash: "2 3" },
  "deepseek-v4-pro-design-skill-v3": { color: "#41b883", dash: "10 3 2 3" },
  "deepseek-v4-flash-0731-design-skill": { color: "#b23b58", dash: "8 4" },
  "gpt-5-5-xhigh": { color: "#2f6fc3" },
  "gpt-5-5-xhigh-design-skill": { color: "#2f6fc3", dash: "8 4" },
  "deepseek-v4-pro-general-handbook": { color: "#0072B2", dash: "8 4" },
  "deepseek-v4-pro-compact-workflow": { color: "#D55E00", dash: "2 3" },
  "deepseek-v4-pro-decision-tree": { color: "#009E73", dash: "10 3 2 3" },
  "deepseek-v4-pro-circuit-knowledge": { color: "#AA4499", dash: "6 3 1 3" },
  "gpt-5-6-sol-max-reference-topology-skill": { color: "#41e3a5", dash: "8 4" },
  "deepseek-v4-pro-reference-topology-skill": { color: "#6047ad", dash: "8 4" },
};
const SKILL_COMPARISON_STYLE: Record<string, { color: string; dash?: string }> = {
  "deepseek-v4-pro": { color: "#A4393B" },
  "deepseek-v4-pro-design-skill": { color: "#D55E00", dash: "8 4" },
  "deepseek-v4-pro-design-skill-v2": { color: "#009E73", dash: "2 3" },
  "deepseek-v4-pro-design-skill-v3": { color: "#0072B2", dash: "10 3 2 3" },
  "deepseek-v4-flash-0731": { color: "#D55E00" },
  "deepseek-v4-flash-0731-design-skill": { color: "#D55E00", dash: "8 4" },
  "gpt-5-5-xhigh": { color: "#009E73" },
  "gpt-5-5-xhigh-design-skill": { color: "#009E73", dash: "8 4" },
  "deepseek-v4-pro-general-handbook": { color: "#0072B2", dash: "8 4" },
  "deepseek-v4-pro-compact-workflow": { color: "#D55E00", dash: "2 3" },
  "deepseek-v4-pro-decision-tree": { color: "#009E73", dash: "10 3 2 3" },
  "deepseek-v4-pro-circuit-knowledge": { color: "#AA4499", dash: "6 3 1 3" },
  "gpt-5-6-sol-max": { color: "#41e3a5" },
  "gpt-5-6-sol-max-reference-topology-skill": { color: "#41e3a5", dash: "8 4" },
  "deepseek-v4-pro-reference-topology-skill": { color: "#6047ad", dash: "8 4" },
};
const REFERENCE_STYLE: Record<string, { color: string; dash?: string }> = {
  "gpt-5-6-sol-max": { color: "#41e3a5" },
  "gpt-5-6-sol-max-reference-topology-skill": { color: "#41e3a5", dash: "8 4" },
  "deepseek-v4-pro": { color: "#6047ad" },
  "deepseek-v4-pro-reference-topology-skill": { color: "#6047ad", dash: "8 4" },
};
const SKILL_VERSION_LEGEND_ROWS: Array<[string | null, string | null]> = [
  ["deepseek-v4-pro", "deepseek-v4-pro-design-skill"],
  [null, "deepseek-v4-pro-design-skill-v2"],
  [null, "deepseek-v4-pro-design-skill-v3"],
  [null, "deepseek-v4-pro-circuit-knowledge"],
];
const REFERENCE_LEGEND_ROWS: Array<[string | null, string | null]> = [
  ["gpt-5-6-sol-max", "gpt-5-6-sol-max-reference-topology-skill"],
  ["deepseek-v4-pro", "deepseek-v4-pro-reference-topology-skill"],
];
const KNOWLEDGE_FORMAT_LEGEND_ROWS: Array<[string | null, string | null]> = [
  ["deepseek-v4-pro", "deepseek-v4-pro-general-handbook"],
  [null, "deepseek-v4-pro-compact-workflow"],
  [null, "deepseek-v4-pro-decision-tree"],
];
const SKILL_LINKS: Record<string, string> = {
  "deepseek-v4-pro-design-skill": "/skills/design-analog-circuits/v1",
  "deepseek-v4-flash-0731-design-skill": "/skills/design-analog-circuits/v1",
  "gpt-5-5-xhigh-design-skill": "/skills/design-analog-circuits/v1",
  "deepseek-v4-pro-design-skill-v2": "/skills/design-analog-circuits/v2",
  "deepseek-v4-pro-design-skill-v3": "/skills/design-analog-circuits/v3",
  "deepseek-v4-pro-general-handbook": "/skills/analog-circuit-design-handbook",
  "deepseek-v4-pro-compact-workflow": "/skills/analog-circuit-compact-workflow",
  "deepseek-v4-pro-decision-tree": "/skills/analog-circuit-failure-tree",
  "deepseek-v4-pro-circuit-knowledge": "/skills/design-analog-circuits/v4",
  "gpt-5-6-sol-max-reference-topology-skill": "/skills/analog-circuit-reference-topologies",
  "deepseek-v4-pro-reference-topology-skill": "/skills/analog-circuit-reference-topologies",
};

const SKILL_SERIES_LABELS: Record<string, string> = {
  "deepseek-v4-pro-general-handbook": "+ Skill 1 (General handbook)",
  "deepseek-v4-pro-compact-workflow": "+ Skill 2 (Compact workflow)",
  "deepseek-v4-pro-decision-tree": "+ Skill 3 (Decision tree)",
  "deepseek-v4-pro-design-skill": "+ Skill 4 (Design V1)",
  "deepseek-v4-pro-design-skill-v2": "+ Skill 5 (Design V2)",
  "deepseek-v4-pro-design-skill-v3": "+ Skill 6 (Design V3)",
  "deepseek-v4-pro-circuit-knowledge": "+ Skill 7 (Circuit knowledge)",
  "gpt-5-6-sol-max-reference-topology-skill": "gpt-5-6-sol [max] + Skill 8",
  "deepseek-v4-pro-reference-topology-skill": "deepseek-v4-pro-0813 [max] + Skill 8",
};

function publicSeriesLabel(figureId: string, id: string, label: string) {
  if (id === "deepseek-v4-pro" && (figureId === "skill-version-timecourse-6h"
    || figureId === "skill-knowledge-format-timecourse-6h")) return "No Skill";
  return SKILL_SERIES_LABELS[id]
    ?? label.replace(/^deepseek-v4-flash-0731(?= \[| \+|$)/, "deepseek-v4-flash");
}

function percent(value: unknown) {
  return `${Number(value).toFixed(1)}%`;
}

function TimecourseFigure({ figure }: { figure: FigureDefinition }) {
  const skillLegendRows = figure.id === "skill-version-timecourse-6h"
    ? SKILL_VERSION_LEGEND_ROWS
    : figure.id === "reference-topology-skill-timecourse-6h"
      ? REFERENCE_LEGEND_ROWS
      : figure.id === "skill-knowledge-format-timecourse-6h"
        ? KNOWLEDGE_FORMAT_LEGEND_ROWS
        : null;
  const { data, labels } = useMemo(() => {
    const byTime = new Map<number, Record<string, number>>();
    const series = new Map<string, { label: string; order: number; latestHour: number; latestRate: number }>();
    for (const row of figure.rows) {
      const hour = Number(row.elapsed_hours);
      const rate = Number(row.binary_pass_rate) * 100;
      const point = byTime.get(hour) ?? { hours: hour };
      point[row.series_id] = rate;
      byTime.set(hour, point);
      const previous = series.get(row.series_id);
      series.set(row.series_id, {
        label: publicSeriesLabel(figure.id, row.series_id, row.series_label),
        order: row.series_order,
        latestHour: previous && previous.latestHour > hour ? previous.latestHour : hour,
        latestRate: previous && previous.latestHour > hour ? previous.latestRate : rate,
      });
    }
    const points = [...byTime.values()].sort((a, b) => a.hours - b.hours);
    // Each series' score at two hours: its latest value at or before 2 h on the step curve.
    const twoHour = new Map<string, number>();
    for (const point of points) {
      if (point.hours > 2) break;
      for (const id of series.keys()) if (point[id] != null) twoHour.set(id, point[id]);
    }
    const early = (id: string) => twoHour.get(id) ?? -1;
    return {
      data: points,
      // Highest six-hour score first; the two-hour score breaks ties, as in the paper.
      labels: [...series.entries()].sort(
        (a, b) => b[1].latestRate - a[1].latestRate
          || early(b[0]) - early(a[0])
          || a[1].order - b[1].order,
      ),
    };
  }, [figure]);
  const seriesStyles = useMemo(() => {
    const hasSolMax = labels.some(([id]) => id === SOL_MAX_SERIES_ID);
    const isSkillComparison = figure.id === "skill-version-timecourse-6h"
      || figure.id === "reference-topology-skill-timecourse-6h"
      || figure.id === "skill-knowledge-format-timecourse-6h";
    let nextColor = hasSolMax ? 1 : 0;
    return new Map(labels.map(([id]) => [
      id,
      (figure.id === "reference-topology-skill-timecourse-6h" ? REFERENCE_STYLE[id] : undefined)
        ?? (isSkillComparison ? SKILL_COMPARISON_STYLE[id] : undefined) ?? SERIES_STYLE[id] ?? {
        color: id === SOL_MAX_SERIES_ID ? COLORS[0] : COLORS[nextColor++ % COLORS.length],
      },
    ]));
  }, [figure.id, labels]);
  const labelById = useMemo(
    () => new Map(labels.map(([id, series]) => [id, series.label])),
    [labels],
  );

  const legendItem = (id: string | null, key: string) => {
    if (!id) return <span key={key} aria-hidden="true" />;
    const label = labelById.get(id) ?? id;
    const skillHref = SKILL_LINKS[id];
    return (
      <span key={key} className="inline-flex min-w-0 items-center gap-1.5">
        <span
          className="inline-block w-4 shrink-0 border-t-2"
          style={{
            borderColor: seriesStyles.get(id)?.color,
            borderTopStyle: seriesStyles.get(id)?.dash ? "dashed" : "solid",
          }}
          aria-hidden="true"
        />
        {skillHref ? (
          <a
            href={withBase(skillHref)}
            className="underline decoration-line underline-offset-2 transition-colors hover:text-ink"
            title={`Read ${label}`}
          >
            {label}
          </a>
        ) : (
          <span>{label}</span>
        )}
      </span>
    );
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="timecourse-plot min-h-0 shrink-0">
        <StepLineChart data={data} labels={labels} seriesStyles={seriesStyles} />
      </div>
      <div data-timecourse-legend className="mt-2 border-t border-line-soft pt-4">
        {skillLegendRows ? (
          // One entry per line, baselines first, as in the other cards.
          <div className="flex flex-col items-start gap-y-1 text-xs text-muted">
            {skillLegendRows
              .flatMap(([baseline, skill]) => [baseline, skill])
              .filter((id): id is string => id != null)
              .map((id) => legendItem(id, id))}
          </div>
        ) : (
          <div className="flex flex-col items-start gap-y-1 text-xs text-muted">
            {labels.map(([id]) => legendItem(id, id))}
          </div>
        )}
      </div>
    </div>
  );
}

const X_TICKS = [0, 1, 2, 3, 4, 5, 6];
const Y_TICKS = [0, 25, 50, 75, 100];

type SeriesMeta = { label: string; order: number; latestHour: number; latestRate: number };

/** Step-after line chart on fixed 0–6h / 0–100% domains, with a hover tooltip. */
function StepLineChart({
  data,
  labels,
  seriesStyles,
}: {
  data: Array<Record<string, number>>;
  labels: Array<[string, SeriesMeta]>;
  seriesStyles: Map<string, { color: string; dash?: string }>;
}) {
  const [wrapRef, size] = useChartSize<HTMLDivElement>({ w: 600, h: 300 });
  const [hover, setHover] = useState<{ row: Record<string, number>; x: number; y: number } | null>(null);
  const width = size.w;
  const height = size.h;
  // These margins set the .timecourse-plot height in index.css; change both together.
  const plotLeft = 60;
  const plotTop = 10;
  const plotRight = width - 20;
  const plotBottom = height - 20;
  const plotWidth = Math.max(40, plotRight - plotLeft);
  const plotHeight = Math.max(40, plotBottom - plotTop);
  const px = (h: number) => plotLeft + (h / 6) * plotWidth;
  const py = (v: number) => plotTop + (1 - v / 100) * plotHeight;

  const pathFor = (id: string): string => {
    let d = "";
    let pen = false;
    for (const row of data) {
      const v = row[id];
      if (v == null) {
        pen = false;
        continue;
      }
      const X = px(row.hours);
      const Y = py(v);
      d += pen ? ` H ${X} V ${Y}` : `M ${X} ${Y}`;
      pen = true;
    }
    return d;
  };

  const onMove = (event: React.MouseEvent) => {
    if (data.length === 0) return;
    const box = wrapRef.current!.getBoundingClientRect();
    const mx = event.clientX - box.left;
    const hour = ((mx - plotLeft) / plotWidth) * 6;
    let nearest = data[0];
    for (const row of data) {
      if (Math.abs(row.hours - hour) < Math.abs(nearest.hours - hour)) nearest = row;
    }
    setHover({ row: nearest, x: mx, y: event.clientY - box.top });
  };

  const hoverRows = hover
    ? labels
        .map(([id, meta]) => ({ id, label: meta.label, value: hover.row[id] }))
        .filter((item) => item.value != null)
        .sort((a, b) => b.value - a.value)
    : [];

  return (
    <div ref={wrapRef} className="relative h-full" onMouseLeave={() => setHover(null)}>
      <svg width={width} height={height} className="block" role="img">
        {X_TICKS.map((tv) => (
          <line key={`gx-${tv}`} x1={px(tv)} y1={plotTop} x2={px(tv)} y2={plotBottom} stroke="var(--color-line-soft)" />
        ))}
        {Y_TICKS.map((tv) => (
          <line key={`gy-${tv}`} x1={plotLeft} y1={py(tv)} x2={plotRight} y2={py(tv)} stroke="var(--color-line-soft)" />
        ))}
        <line x1={plotLeft} y1={plotTop} x2={plotLeft} y2={plotBottom} stroke="var(--color-line)" />
        <line x1={plotLeft} y1={plotBottom} x2={plotRight} y2={plotBottom} stroke="var(--color-line)" />
        {X_TICKS.map((tv) => (
          <text
            key={`tx-${tv}`}
            x={px(tv)}
            y={plotBottom + 6}
            textAnchor="middle"
            dominantBaseline="hanging"
            fill="var(--color-muted)"
            fontSize={11}
          >
            {tv}h
          </text>
        ))}
        {Y_TICKS.map((tv) => (
          <text
            key={`ty-${tv}`}
            x={plotLeft - 6}
            y={py(tv)}
            textAnchor="end"
            dominantBaseline="central"
            fill="var(--color-muted)"
            fontSize={11}
          >
            {percent(tv)}
          </text>
        ))}
        {labels.map(([id]) => (
          <path
            key={id}
            d={pathFor(id)}
            fill="none"
            stroke={seriesStyles.get(id)?.color}
            strokeDasharray={seriesStyles.get(id)?.dash}
            strokeWidth={2.2}
          />
        ))}
        {/* Hover layer */}
        <rect
          x={plotLeft}
          y={plotTop}
          width={plotWidth}
          height={plotHeight}
          fill="transparent"
          onMouseMove={onMove}
        />
        {hover && (
          <line
            x1={px(hover.row.hours)}
            y1={plotTop}
            x2={px(hover.row.hours)}
            y2={plotBottom}
            stroke="var(--color-faint)"
            strokeDasharray="3 3"
            pointerEvents="none"
          />
        )}
      </svg>
      {hover && hoverRows.length > 0 && (
        <div
          className="pointer-events-none absolute z-10 max-w-64 border border-line bg-surface px-2.5 py-1.5 text-[12px] shadow-xl"
          style={{
            left: hover.x,
            top: hover.y,
            transform: hover.x > plotLeft + plotWidth * 0.6
              ? "translate(calc(-100% - 12px), -50%)"
              : "translate(12px, -50%)",
          }}
        >
          <div className="mb-1 font-medium">{hover.row.hours.toFixed(1)} hours</div>
          {hoverRows.map((item) => (
            <div key={item.id} className="flex items-center justify-between gap-4">
              <span className="flex min-w-0 items-center gap-1.5">
                <span
                  className="inline-block w-3 shrink-0 border-t-2"
                  style={{
                    borderColor: seriesStyles.get(item.id)?.color,
                    borderTopStyle: seriesStyles.get(item.id)?.dash ? "dashed" : "solid",
                  }}
                  aria-hidden="true"
                />
                <span className="truncate">{item.label}</span>
              </span>
              <span className="shrink-0 font-data">{percent(item.value)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function TimecourseCard({ figure }: { figure: FigureDefinition }) {
  return (
    <article data-timecourse-figure={figure.id} className="timecourse-card flex w-full min-w-0 flex-col border border-line bg-surface p-4">
      {figure.title ? (
        <>
          {/* Cards share a fixed width and header height, so the plots line up in any 3-, 2- or
              1-column layout; each grid row stretches its cards to its longest legend. */}
          <header className="h-[4.25rem] shrink-0">
            <h3 className="text-base font-semibold tracking-tight">{figure.title}</h3>
            <p className="mt-1 line-clamp-2 text-xs leading-5 text-muted">{figure.subtitle}</p>
          </header>
          <TimecourseFigure figure={figure} />
        </>
      ) : (
        <>
          <div className="h-[4.25rem] shrink-0" />
          <div className="timecourse-plot animate-pulse bg-raised/40" />
          <div className="mt-2 h-[11rem]" />
        </>
      )}
    </article>
  );
}

export default function V2ResultsFigures({
  edition = LATEST_EDITION.id,
}: {
  edition?: string;
}) {
  const figures = useJson<FigurePayload>(figuresDataUrl(edition));
  const grouped = useMemo(() => {
    if (!figures.data) return { figures: [], error: null };
    try {
      return { figures: groupPaperSkillFigures(figures.data.figures), error: null };
    } catch (error) {
      return { figures: [], error: error instanceof Error ? error.message : "Could not group the Skill comparisons." };
    }
  }, [figures.data]);
  const displayedFigures = figures.data
    ? TIMECOURSE_FIGURE_IDS.flatMap((id) => {
        const figure = grouped.figures.find((candidate) => candidate.id === id);
        return figure ? [figure] : [];
      })
    : TIMECOURSE_FIGURE_IDS.map((id) => ({ id } as FigureDefinition));
  return (
    <section>
      <SectionHeading id="v2-timecourse-results" title="Performance Factors" />
      {figures.error || grouped.error ? (
        <p className="border border-rose/30 bg-surface px-4 py-3 text-sm text-rose">{figures.error || grouped.error}</p>
      ) : (
        <div data-timecourse-comparisons className="grid grid-cols-[repeat(auto-fill,minmax(0,20rem))] justify-center gap-4">
          {displayedFigures.map((figure) => <TimecourseCard key={figure.id} figure={figure} />)}
        </div>
      )}
    </section>
  );
}
