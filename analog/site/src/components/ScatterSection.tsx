import { type CSSProperties, useLayoutEffect, useMemo, useState } from "react";
import ConfigProvider from "antd/es/config-provider";
import Segmented from "antd/es/segmented";
import Tabs from "antd/es/tabs";
import theme from "antd/es/theme";
import { controlTheme, foundations } from "../design-system/foundations";
import { FilterChips } from "../design-system/FilterChips";
import "./scatter-plot.css";
import { usePageHref } from "../lib/router";
import { LATEST_EDITION } from "../lib/editions";
import type { LeaderboardEntry } from "../lib/types";
import {
  formatMinutes,
  formatPassRate,
  formatPercent,
  formatTokens,
  isOpenWeightModel,
  VENDOR_NAMES,
  vendorColor,
  vendorLogo,
} from "../lib/format";
import { useLocale, type Messages } from "../lib/i18n";
import { modelPath } from "../lib/modelRoutes";
import { defaultVisibleIds } from "../lib/models";
import { releaseMonths, V2_RELEASE_DATES } from "../lib/releaseDates";
import { useIsNarrow } from "../lib/useMediaQuery";
import { useChartSize } from "../lib/useChartSize";
import ModelFilter from "./ModelFilter";
import { Waveform } from "./Hero";

type MetricId = "tokens" | "steps" | "latency" | "cost" | "release";
type ScaleMode = "log" | "linear";
type LabelsMode = "frontier" | "all" | "off";

interface MetricConfig {
  id: MetricId;
  labelKey: keyof Messages;
  axisLabelKey: keyof Messages;
  linearAxisLabelKey?: keyof Messages;
  value: (e: LeaderboardEntry) => number | null | undefined;
  scale: ScaleMode;
  scaleToggle?: boolean;
  domain: [number, number];
  ticks: number[];
  format: (v: number) => string;
  /** Score (%) the "more efficient" caption is centred on; the plot's top edge by default. */
  captionAt?: number;
  /** Corner the caption keeps, moving down past any model instead of switching sides. */
  captionCorner?: "left" | "right";
  /** Tick text centred between grid lines rather than on them. */
  tickLabels?: Array<{ at: number; text: string }>;
  /** Score over time: overall + open-weight frontiers, gap band, and vendor legend. */
  timeline?: boolean;
}

const METRICS: MetricConfig[] = [
  {
    id: "cost",
    labelKey: "metricCost",
    axisLabelKey: "axisCost",
    linearAxisLabelKey: "axisCostLinear",
    value: (e) => e.avgCostUsd,
    scale: "log",
    scaleToggle: true,
    domain: [0.1, 50],
    ticks: [0.1, 0.25, 0.5, 1, 2, 5, 10, 20, 50],
    format: (v) => (v === 0 ? "$0" : v < 1 ? `$${v}` : `$${Math.round(v)}`),
  },
  {
    id: "steps",
    labelKey: "metricSteps",
    axisLabelKey: "axisSteps",
    value: (e) => e.avgSteps,
    scale: "linear",
    domain: [0, 250],
    ticks: [0, 50, 100, 150, 200, 250],
    format: (v) => `${Math.round(v)}`,
  },
  {
    id: "latency",
    labelKey: "metricLatency",
    axisLabelKey: "axisLatency",
    value: (e) => e.avgMinutes,
    scale: "linear",
    domain: [0, 125],
    captionCorner: "left",
    ticks: [0, 30, 60, 90, 120],
    format: (v) => `${v}m`,
  },
  {
    id: "tokens",
    labelKey: "metricTokens",
    axisLabelKey: "axisTokens",
    linearAxisLabelKey: "axisTokensLinear",
    value: (e) => e.avgOutputTokens,
    scale: "log",
    scaleToggle: true,
    domain: [15000, 1000000],
    ticks: [20000, 50000, 100000, 200000, 500000, 1000000],
    format: (v) => (v >= 1_000_000 ? `${v / 1_000_000}M` : formatTokens(v)),
    captionAt: 85,
  },
];

function monthText(month: number): string {
  return `${Math.floor(month / 12)}-${String((month % 12) + 1).padStart(2, "0")}`;
}

/** V2 only: score against each model's release date, with overall & open-weight frontiers. */
const RELEASE_METRIC: MetricConfig = {
  id: "release",
  labelKey: "metricRelease",
  axisLabelKey: "axisRelease",
  value: (e) => {
    const date = V2_RELEASE_DATES[e.model];
    return date ? releaseMonths(date) : null;
  },
  scale: "linear",
  // Fitted to the models on show by fitReleaseAxis.
  domain: [0, 1],
  ticks: [],
  format: (v) => monthText(Math.floor(v)),
  timeline: true,
};

/**
 * One column per month across the evaluated release span, adding a lead/trail month
 * only when the earliest/newest release sits too close to a month boundary.
 */
function fitReleaseAxis(metric: MetricConfig, entries: LeaderboardEntry[]): MetricConfig {
  const months = entries.map(metric.value).filter((v): v is number => typeof v === "number");
  if (!months.length) return metric;
  const minVal = Math.min(...months);
  const maxVal = Math.max(...months);
  const first = Math.floor(minVal) - (minVal - Math.floor(minVal) < 0.45 ? 1 : 0);
  const last = Math.floor(maxVal) + 1 + (maxVal - Math.floor(maxVal) > 0.35 ? 1 : 0);
  const ticks = Array.from({ length: last - first + 1 }, (_, i) => first + i);
  return {
    ...metric,
    domain: [first, last],
    ticks,
    tickLabels: ticks.slice(0, -1).map((m) => ({ at: m + 0.5, text: monthText(m) })),
  };
}

/** Fit a clean linear axis when the user toggles Cost or Output tokens to linear scale. */
function fitLinearAxis(metric: MetricConfig, entries: LeaderboardEntry[]): MetricConfig {
  const values = entries
    .map(metric.value)
    .filter((v): v is number => typeof v === "number" && Number.isFinite(v) && v >= 0);
  const rawMax = values.length ? Math.max(...values) : metric.domain[1];
  const step =
    metric.id === "cost"
      ? rawMax <= 10
        ? 2
        : rawMax <= 25
          ? 5
          : 10
      : rawMax <= 150000
        ? 50000
        : rawMax <= 500000
          ? 100000
          : 200000;
  const max = Math.max(step, Math.ceil((rawMax * 1.08) / step) * step);
  const ticks: number[] = [];
  for (let v = 0; v <= max + step * 0.001; v += step) ticks.push(Math.round(v));
  return {
    ...metric,
    scale: "linear",
    axisLabelKey: metric.linearAxisLabelKey ?? metric.axisLabelKey,
    domain: [0, max],
    ticks,
  };
}

const Y_MAX = 100;

function initialMetric(metrics: MetricConfig[]): MetricId {
  const param = new URLSearchParams(location.search).get("metric");
  if (metrics.some((m) => m.id === param)) return param as MetricId;
  return metrics.some((m) => m.id === "release") ? "release" : "cost";
}

export default function ScatterSection({
  edition = LATEST_EDITION.id,
  pinned = false,
  entries,
  visibleIds,
  onVisibleIdsChange,
  hiddenVendors,
  onHiddenVendorsChange,
  activeId,
  onActivate,
  onClear,
}: {
  edition?: string;
  pinned?: boolean;
  entries?: LeaderboardEntry[];
  visibleIds: Set<string> | null;
  onVisibleIdsChange: (next: Set<string> | null) => void;
  hiddenVendors: Set<string>;
  onHiddenVendorsChange: (next: Set<string>) => void;
  activeId: string | null;
  onActivate: (id: string) => void;
  onClear: () => void;
}) {
  const { t, locale } = useLocale();
  const { token } = theme.useToken();
  const { toolbarTheme, plotStyle } = useMemo(() => {
    const values = foundations(token);
    const plotStyle = {
      ...Object.fromEntries(Object.entries(values.color).map(([key, value]) => [`--cfe-${key}`, value])),
      "--plot-radius": `${values.radius.large}px`,
      "--plot-note": `${values.typography.note.size}px`,
    } as CSSProperties;
    return { toolbarTheme: controlTheme(values), plotStyle };
  }, [token]);
  const metrics = [RELEASE_METRIC, ...METRICS];
  const [metricId, setMetricId] = useState<MetricId>(() => initialMetric(metrics));
  const [scaleMode, setScaleMode] = useState<ScaleMode>("log");
  const [labelsMode, setLabelsMode] = useState<LabelsMode>("frontier");
  const selected = metrics.find((m) => m.id === metricId)!;

  const modelFiltered = entries?.filter((e) =>
    (visibleIds ?? defaultVisibleIds(entries)).has(e.id),
  );
  // Fit axis from all ModelFilter-selected entries so toggling companies doesn't jump the axes.
  const metric = !modelFiltered
    ? selected
    : selected.timeline
      ? fitReleaseAxis(selected, modelFiltered)
      : selected.scaleToggle && scaleMode === "linear"
        ? fitLinearAxis(selected, modelFiltered)
        : selected;

  const metricEligible = (modelFiltered ?? []).filter((e) => {
    const v = metric.value(e);
    return typeof v === "number" && Number.isFinite(v) && (metric.scale !== "log" || v > 0);
  });

  // Companies available in the current plot (alphabetized, matching Razavi Bench).
  const vendors = [...new Set(metricEligible.map((e) => e.vendor))].sort((a, b) =>
    (VENDOR_NAMES[a] ?? a).localeCompare(VENDOR_NAMES[b] ?? b),
  );

  const openCount = metricEligible.filter(isOpenWeightModel).length;
  const closedCount = metricEligible.length - openCount;
  const openVendorSet = new Set(metricEligible.filter(isOpenWeightModel).map((e) => e.vendor));
  const closedVendorSet = new Set(
    metricEligible.filter((e) => !isOpenWeightModel(e)).map((e) => e.vendor),
  );
  const allOpenHidden = openVendorSet.size > 0 && [...openVendorSet].every((v) => hiddenVendors.has(v));
  const allClosedHidden =
    closedVendorSet.size > 0 && [...closedVendorSet].every((v) => hiddenVendors.has(v));

  const plottedEntries = modelFiltered?.filter((e) => !hiddenVendors.has(e.vendor));
  const anyVendorHidden = vendors.some((v) => hiddenVendors.has(v));
  const allVendorsHidden = vendors.length > 0 && vendors.every((v) => hiddenVendors.has(v));

  function toggleVendor(vendor: string) {
    const next = new Set(hiddenVendors);
    if (next.has(vendor)) next.delete(vendor);
    else next.add(vendor);
    onHiddenVendorsChange(next);
  }

  function toggleWeightGroup(group: "open" | "closed") {
    const targetSet = group === "open" ? openVendorSet : closedVendorSet;
    const otherSet = group === "open" ? closedVendorSet : openVendorSet;
    const onlyThisShown =
      [...targetSet].every((v) => !hiddenVendors.has(v)) &&
      [...otherSet].every((v) => hiddenVendors.has(v));
    if (onlyThisShown) {
      onHiddenVendorsChange(new Set());
    } else {
      const next = new Set(hiddenVendors);
      for (const v of targetSet) next.delete(v);
      for (const v of otherSet) next.add(v);
      onHiddenVendorsChange(next);
    }
  }

  function showAllVendors() {
    onHiddenVendorsChange(new Set());
  }

  function clearAllVendors() {
    onHiddenVendorsChange(new Set((modelFiltered ?? []).map((e) => e.vendor)));
  }

  return (
    <section>
      <ConfigProvider theme={toolbarTheme}>
        <div className="scatter-toolbar benchmark-compact" style={plotStyle}>
          <div className="scatter-controls">
            <Tabs
              className="metric-tabs"
              activeKey={metricId}
              animated={{ inkBar: true, tabPane: false }}
              items={metrics.map((m) => ({ key: m.id, label: t[m.labelKey] }))}
              onChange={(id) => setMetricId(id as MetricId)}
            />
            <div className="scatter-options">
              {selected.scaleToggle && (
                <Segmented<ScaleMode>
                  aria-label={locale === "zh" ? "坐标轴刻度" : "Axis scale"}
                  value={scaleMode}
                  onChange={setScaleMode}
                  options={[
                    { value: "log", label: t.scaleLog },
                    { value: "linear", label: t.scaleLinear },
                  ]}
                />
              )}
              <div className="label-options">
                <span>{t.labelsHeading}</span>
                <Segmented<LabelsMode>
                  aria-label={t.labelsHeading}
                  value={labelsMode}
                  onChange={setLabelsMode}
                  options={[
                    { value: "frontier", label: t.labelsFrontier },
                    { value: "all", label: t.labelsAll },
                    { value: "off", label: t.labelsOff },
                  ]}
                />
              </div>
              {entries && (
                <div className="scatter-models">
                  <ModelFilter entries={entries} selected={visibleIds} onChange={onVisibleIdsChange} />
                </div>
              )}
            </div>
          </div>
          {metric.timeline && (
            <div className="scatter-legend">
              <span className="frontier-key text-ink">
                <svg width="20" height="5" viewBox="0 0 24 6" aria-hidden="true">
                  <line
                    x1="0"
                    y1="3"
                    x2="24"
                    y2="3"
                    stroke="var(--color-muted)"
                    strokeWidth="1.8"
                    strokeDasharray="5 4"
                  />
                </svg>
                {t.overallFrontier}
              </span>
              <span className="frontier-key font-medium text-accent-ink">
                <svg width="20" height="5" viewBox="0 0 24 6" aria-hidden="true">
                  <line
                    x1="0"
                    y1="3"
                    x2="24"
                    y2="3"
                    stroke="var(--color-accent)"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                  />
                </svg>
                {t.openWeightFrontier}
              </span>
              <span className="weight-filters">
                <button
                  type="button"
                  aria-pressed={!allClosedHidden}
                  onClick={() => toggleWeightGroup("closed")}
                  className={`inline-flex cursor-pointer items-center gap-1.5 transition-colors ${
                    allClosedHidden ? "text-faint line-through hover:text-muted" : "hover:text-ink"
                  }`}
                >
                  <svg width="10" height="10" viewBox="0 0 12 12" aria-hidden="true">
                    <circle
                      cx="6"
                      cy="6"
                      r="4.5"
                      fill="var(--color-muted)"
                      opacity={allClosedHidden ? 0.35 : 1}
                    />
                  </svg>
                  {t.closedModelsCount.replace("{count}", String(closedCount))}
                </button>
                <button
                  type="button"
                  aria-pressed={!allOpenHidden}
                  onClick={() => toggleWeightGroup("open")}
                  className={`inline-flex cursor-pointer items-center gap-1.5 transition-colors ${
                    allOpenHidden ? "text-faint line-through hover:text-muted" : "hover:text-accent-ink"
                  }`}
                >
                  <svg width="10" height="10" viewBox="0 0 12 12" aria-hidden="true">
                    <circle
                      cx="6"
                      cy="6"
                      r="4.8"
                      fill="var(--color-accent)"
                      opacity={allOpenHidden ? 0.35 : 1}
                    />
                    <circle cx="6" cy="6" r="1.9" fill="var(--color-bg)" />
                  </svg>
                  {t.openWeightModelsCount.replace("{count}", String(openCount))}
                </button>
              </span>
            </div>
          )}
          {vendors.length > 0 && (
            <div className="scatter-vendors">
              <FilterChips
                label={locale === "zh" ? "厂商" : "Companies"}
                options={vendors.map((v) => ({
                  value: v,
                  label: VENDOR_NAMES[v] ?? v,
                  color: vendorColor(v),
                }))}
                selected={vendors.filter((v) => !hiddenVendors.has(v))}
                onChange={(_, vendor) => toggleVendor(vendor)}
              />
              <div className="vendor-actions">
                <button type="button" onClick={showAllVendors} disabled={!anyVendorHidden}>
                  {t.showAll}
                </button>
                <button type="button" onClick={clearAllVendors} disabled={allVendorsHidden}>
                  {t.clearAll}
                </button>
              </div>
            </div>
          )}
        </div>
      </ConfigProvider>

      <div className="scatter-frame cfe-plot font-data" style={plotStyle}>
        {plottedEntries ? (
          <Chart
            edition={edition}
            pinned={pinned}
            entries={plottedEntries}
            metric={metric}
            labelsMode={labelsMode}
            vendorFiltered={anyVendorHidden}
            allVendorsHidden={allVendorsHidden}
            activeId={activeId}
            onActivate={onActivate}
            onClear={onClear}
          />
        ) : (
          <div className="scatter-plot animate-pulse bg-raised/40" />
        )}
      </div>
      {/* The settling trace sits below the plot and its ticks. */}
      <div className="mt-2 -mb-6 opacity-30">
        <Waveform />
      </div>
    </section>
  );
}

type Rect = { x: number; y: number; w: number; h: number };

type CaptionSpot = { corner: "left" | "right"; rect: Rect };

const CAPTION_INSET = 10;

function captionSpot(
  text: string,
  layout: ChartLayout,
  dots: Array<{ x: number; y: number }>,
  top: number,
  only?: CaptionSpot["corner"],
): CaptionSpot {
  const w = 34 + [...text].reduce((sum, ch) => sum + (ch.codePointAt(0)! >= 0x2e80 ? 16 : 8.5), 0);
  const h = 28;
  const corners = [
    { corner: "left" as const, x: layout.plotLeft + CAPTION_INSET },
    { corner: "right" as const, x: layout.plotLeft + layout.plotWidth - CAPTION_INSET - w },
  ].filter((c) => !only || c.corner === only);
  const clear = (r: Rect) =>
    dots.every((d) => d.x < r.x - 40 || d.x > r.x + r.w + 40 || d.y < r.y - 10 || d.y > r.y + r.h + 10);
  const lowest = only ? layout.plotTop + layout.plotHeight - h - top : layout.plotHeight / 4;
  for (let shift = 0; shift <= lowest; shift += 4) {
    for (const { corner, x } of corners) {
      const rect = { x, y: top + shift, w, h };
      if (clear(rect)) return { corner, rect };
    }
  }
  const fallback = corners[corners.length - 1];
  return { corner: fallback.corner, rect: { x: fallback.x, y: top, w, h } };
}

interface LabelPlacement {
  labelDx: number;
  labelDy: number;
  anchor: "start" | "end" | "middle";
  hidden?: boolean;
  /** End of the leader line (from the dot) when the label sits away from its dot. */
  leader?: { dx: number; dy: number };
}

type LabelMode = "auto" | "fit" | "stepFrontier" | "hidden";

const MODEL_LABEL_CHAR_WIDTH = 6.8;
const EFFORT_LABEL_CHAR_WIDTH = 6.2;
const EFFORT_LABEL_GAP = 5;
/** Compact labels on narrow charts (~8.5px mono). */
const COMPACT_MODEL_CHAR_WIDTH = 5.1;
const COMPACT_EFFORT_CHAR_WIDTH = 4.5;
const COMPACT_EFFORT_GAP = 3;

function chartLabelWidth(
  text: string,
  effort?: string | null,
  showEffort = true,
  compact = false,
): number {
  const eff = showEffort ? effort : null;
  if (compact) {
    return (
      text.length * COMPACT_MODEL_CHAR_WIDTH +
      (eff ? COMPACT_EFFORT_GAP + eff.length * COMPACT_EFFORT_CHAR_WIDTH : 0)
    );
  }
  return (
    text.length * MODEL_LABEL_CHAR_WIDTH +
    (eff ? EFFORT_LABEL_GAP + eff.length * EFFORT_LABEL_CHAR_WIDTH : 0)
  );
}

type ChartLayout = {
  plotLeft: number;
  plotTop: number;
  plotWidth: number;
  plotHeight: number;
  /** Full SVG width — labels may sit in the right margin but not past this. */
  svgWidth: number;
  svgHeight: number;
};

function placeLabels(
  points: Array<{
    x: number;
    score: number;
    displayText: string;
    effort: string | null;
    showEffort: boolean;
    labelMode?: LabelMode;
    frontierRole?: FrontierRole;
  }>,
  metric: MetricConfig,
  layout: ChartLayout,
  compact = false,
  reserved: Rect[] = [],
  labelScale = 1,
): LabelPlacement[] {
  const { plotLeft, plotTop, plotWidth, plotHeight, svgWidth } = layout;
  const [min, max] = metric.domain;
  const xNorm = (x: number) =>
    metric.scale === "log" ? Math.log(x / min) / Math.log(max / min) : (x - min) / (max - min);
  const px = (p: { x: number }) => plotLeft + xNorm(p.x) * plotWidth;
  const py = (p: { score: number }) => plotTop + (1 - p.score / Y_MAX) * plotHeight;

  const plotBottom = plotTop + plotHeight;
  const minLabelX = plotLeft + 2;
  const maxLabelX = metric.timeline ? plotLeft + plotWidth - 2 : svgWidth - 2;
  const minLabelY = 2;
  const textTop = compact ? 8 : 9;

  type Candidate = { tx: number; ty: number; anchor: LabelPlacement["anchor"] };
  const overlaps = (a: Rect, b: Rect) =>
    a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

  // Reserve space around every dot first so labels never cover a marker.
  const dotHalf = compact ? 6 : 8;
  const placed: Rect[] = [
    ...reserved,
    ...points.map((p) => ({
      x: px(p) - dotHalf,
      y: py(p) - dotHalf,
      w: dotHalf * 2,
      h: dotHalf * 2,
    })),
  ];
  const placedStepLabels: Array<{
    score: number;
    ty: number;
    x: number;
    frontierRole?: FrontierRole;
  }> = [];
  const minStepDy = compact ? 4 : 6;

  return points.map((p) => {
    if (p.labelMode === "hidden") {
      return { labelDx: 0, labelDy: 0, anchor: "start", hidden: true };
    }
    const x = px(p);
    const y = py(p);
    const w = chartLabelWidth(p.displayText, p.effort, p.showEffort, compact) * labelScale;
    const h = compact ? 11 : 13;
    const pad = compact ? 8 : 10;
    const up = compact ? 11 : 12;
    const down = compact ? 16 : 19;
    const down2 = compact ? 24 : 27;
    const downStep = compact ? 15 : 17;

    const preferLeft = x > plotLeft + plotWidth * 0.34;
    const toRight: Candidate[] = [
      { tx: x + pad, ty: y + 3, anchor: "start" },
      { tx: x + pad, ty: y - 9, anchor: "start" },
      { tx: x + pad, ty: y + 13, anchor: "start" },
      { tx: x + pad, ty: y + down2, anchor: "start" },
    ];
    const toLeft: Candidate[] = [
      { tx: x - pad, ty: y + 3, anchor: "end" },
      { tx: x - pad, ty: y - 9, anchor: "end" },
      { tx: x - pad, ty: y + 13, anchor: "end" },
      { tx: x - pad, ty: y + down2, anchor: "end" },
    ];
    const vertical: Candidate[] = [
      { tx: x, ty: y - up, anchor: "middle" },
      { tx: x, ty: y + down, anchor: "middle" },
    ];

    const upLeft0: Candidate = { tx: x - pad, ty: y - 8, anchor: "end" };
    const upRight0: Candidate = { tx: x + pad, ty: y - 8, anchor: "start" };
    const upLeftClear: Candidate = { tx: x - pad, ty: y - up, anchor: "end" };
    const upRightClear: Candidate = { tx: x + pad, ty: y - up, anchor: "start" };
    const upNear: Candidate[] = preferLeft
      ? [upLeft0, upRight0, vertical[0], upLeftClear, upRightClear]
      : [upRight0, upLeft0, vertical[0], upRightClear, upLeftClear];
    const upRightFurther: Candidate[] = [1, 2, 3].map((k) => ({
      tx: x + pad,
      ty: y - 8 - k * h,
      anchor: "start" as const,
    }));
    const upLeftFurther: Candidate[] = [
      ...[1, 2, 3, 4].map((k) => ({
        tx: x - pad,
        ty: y - 8 - k * h,
        anchor: "end" as const,
      })),
      ...[18, 36].flatMap((shift) =>
        [0, 1, 2, 3, 4].map((k) => ({
          tx: x - pad - shift,
          ty: y - 8 - k * h,
          anchor: "end" as const,
        })),
      ),
    ];
    const downNear: Candidate[] = [
      { tx: x + pad, ty: y + downStep, anchor: "start" },
      { tx: x - pad, ty: y + downStep, anchor: "end" },
      vertical[1],
    ];
    const downFurther: Candidate[] = [
      ...[1, 2, 3].map((k) => ({
        tx: x + pad,
        ty: y + downStep + k * h,
        anchor: "start" as const,
      })),
      ...[0, 18].flatMap((shift) =>
        [1, 2, 3].map((k) => ({
          tx: x - pad - shift,
          ty: y + downStep + k * h,
          anchor: "end" as const,
        })),
      ),
    ];
    const stepFrontierCands: Candidate[] = [
      ...upNear,
      ...(preferLeft
        ? [...upLeftFurther, ...upRightFurther]
        : [...upRightFurther, ...upLeftFurther]),
      ...downNear,
      ...downFurther,
      ...(preferLeft ? [toLeft[0], toRight[0]] : [toRight[0], toLeft[0]]),
    ];

    const beside = preferLeft
      ? [...toLeft, ...vertical, ...toRight]
      : [...toRight, ...vertical, ...toLeft];
    const farther: Candidate[] = [1, 2, 3, 4, 5, 6].flatMap((k) => [
      { tx: x + pad, ty: y + 3 - k * (h + 2), anchor: "start" },
      { tx: x + pad, ty: y + 3 + k * (h + 2), anchor: "start" },
      { tx: x - pad, ty: y + 3 - k * (h + 2), anchor: "end" },
      { tx: x - pad, ty: y + 3 + k * (h + 2), anchor: "end" },
    ]);
    const candidates =
      p.labelMode === "stepFrontier"
        ? stepFrontierCands
        : p.labelMode === "fit"
          ? [...beside, ...farther]
          : beside;

    const rectFor = (c: Candidate): Rect => ({
      x: (c.anchor === "start" ? c.tx : c.anchor === "end" ? c.tx - w : c.tx - w / 2) - 2,
      y: c.ty - textTop,
      w: w + 4,
      h,
    });

    const clampToAxes = (c: Candidate): Candidate => {
      let { tx, ty } = c;
      let r = rectFor({ ...c, tx, ty });
      if (r.x < minLabelX) tx += minLabelX - r.x;
      r = rectFor({ ...c, tx, ty });
      if (r.x + r.w > maxLabelX) tx -= r.x + r.w - maxLabelX;
      r = rectFor({ ...c, tx, ty });
      if (r.y + r.h > plotBottom) ty -= r.y + r.h - plotBottom;
      r = rectFor({ ...c, tx, ty });
      if (r.y < minLabelY) ty += minLabelY - r.y;
      return { ...c, tx, ty };
    };

    const inBounds = (r: Rect) =>
      r.x >= minLabelX - 0.5 &&
      r.x + r.w <= maxLabelX + 0.5 &&
      r.y >= minLabelY - 0.5 &&
      r.y + r.h <= plotBottom + 0.5;

    const free = (c: Candidate) => {
      const r = rectFor(c);
      return inBounds(r) && placed.every((box) => !overlaps(r, box));
    };

    const sameTrack = (prev: (typeof placedStepLabels)[number]) =>
      (p.frontierRole != null && prev.frontierRole === p.frontierRole) ||
      Math.abs(x - prev.x) < w + 24;
    const strictMonotonic = (c: Candidate) =>
      placedStepLabels.every((prev) =>
        !sameTrack(prev)
          ? true
          : prev.score > p.score + 1e-6
            ? c.ty >= prev.ty + minStepDy
            : prev.score < p.score - 1e-6
              ? c.ty <= prev.ty - minStepDy
              : true,
      );
    const nonInverted = (c: Candidate) =>
      placedStepLabels.every((prev) =>
        !sameTrack(prev)
          ? true
          : prev.score > p.score + 1e-6
            ? c.ty >= prev.ty
            : prev.score < p.score - 1e-6
              ? c.ty <= prev.ty
              : true,
      );

    const clamped = candidates.map(clampToAxes);
    const found =
      p.labelMode === "stepFrontier"
        ? clamped.find((c) => free(c) && strictMonotonic(c)) ??
          clamped.find((c) => free(c) && nonInverted(c)) ??
          clamped.find(free)
        : clamped.find(free);
    if (!found && p.labelMode === "fit") return { labelDx: 0, labelDy: 0, anchor: "start", hidden: true };
    const chosen =
      found ??
      (p.labelMode === "stepFrontier"
        ? clamped.find((c) => inBounds(rectFor(c)) && nonInverted(c))
        : undefined) ??
      clamped.find((c) => inBounds(rectFor(c))) ??
      clampToAxes(preferLeft ? toLeft[0] : toRight[0]);
    const r = rectFor(chosen);
    placed.push(r);
    if (p.labelMode === "stepFrontier") {
      placedStepLabels.push({
        score: p.score,
        ty: chosen.ty,
        x,
        frontierRole: p.frontierRole,
      });
    }
    const ax = Math.max(r.x, Math.min(x, r.x + r.w));
    const ay = Math.max(r.y, Math.min(y, r.y + r.h));
    const leader =
      p.labelMode && p.labelMode !== "auto" && Math.hypot(ax - x, ay - y) > 16
        ? { dx: ax - x, dy: ay - y }
        : undefined;
    return { labelDx: chosen.tx - x, labelDy: chosen.ty - y, anchor: chosen.anchor, leader };
  });
}

type FrontierRole = "overall" | "open" | null;

type ChartPoint = LeaderboardEntry & {
  x: number;
  jitterPx: number;
  score: number;
  fill: string;
  isOpen: boolean;
  frontierRole: FrontierRole;
  mergedIntoTieLabel: boolean;
  displayText: string;
  showEffort: boolean;
  releaseDate?: string;
} & LabelPlacement;

/** Models that raised the best score as x increases (used for both timeline and Pareto frontier). */
function bestSoFar<P extends { x: number; score: number }>(points: P[]): P[] {
  const frontier: P[] = [];
  for (const p of [...points].sort((a, b) => a.x - b.x || b.score - a.score)) {
    if (!frontier.length || p.score > frontier[frontier.length - 1].score) frontier.push(p);
  }
  return frontier;
}

function stepFrontierPath<P extends { x: number; score: number }>(
  frontier: P[],
  px: (x: number) => number,
  py: (score: number) => number,
  plotRight: number,
): string | null {
  if (!frontier.length) return null;
  return (
    frontier
      .map((p, i) => (i ? `H${px(p.x)}V${py(p.score)}` : `M${px(p.x)},${py(p.score)}`))
      .join("") + `H${plotRight}`
  );
}

function stepFrontierRects<P extends { x: number; score: number }>(
  frontier: P[],
  px: (x: number) => number,
  py: (score: number) => number,
  plotRight: number,
): Rect[] {
  return frontier.flatMap((p, i) => {
    const x = px(p.x);
    const y = py(p.score);
    const toX = i + 1 < frontier.length ? px(frontier[i + 1].x) : plotRight;
    const toY = i + 1 < frontier.length ? py(frontier[i + 1].score) : y;
    return [
      { x, y: y - 1.5, w: toX - x, h: 3 },
      { x: toX - 1.5, y: toY, w: 3, h: y - toY },
    ];
  });
}

interface GapInterval {
  x0: number;
  x1: number;
  topScore: number;
  botScore: number;
  reachesEnd: boolean;
}

function computeGapIntervals<P extends { x: number; score: number }>(
  overall: P[],
  open: P[],
  px: (x: number) => number,
  plotRight: number,
): GapInterval[] {
  if (!overall.length || !open.length) return [];
  const xStart = Math.max(overall[0].x, open[0].x);
  const breaks = [
    ...new Set([
      xStart,
      ...overall.map((p) => p.x).filter((x) => x > xStart),
      ...open.map((p) => p.x).filter((x) => x > xStart),
    ]),
  ].sort((a, b) => a - b);

  const scoreAt = (front: P[], x: number) => {
    let best = front[0].score;
    for (const p of front) {
      if (p.x <= x + 1e-9) best = p.score;
    }
    return best;
  };

  const intervals: GapInterval[] = [];
  for (let i = 0; i < breaks.length; i++) {
    const x0 = px(breaks[i]);
    const reachesEnd = i + 1 === breaks.length;
    const x1 = reachesEnd ? plotRight : px(breaks[i + 1]);
    const topScore = scoreAt(overall, breaks[i]);
    const botScore = scoreAt(open, breaks[i]);
    if (x1 > x0 + 0.5 && topScore > botScore + 0.05) {
      intervals.push({ x0, x1, topScore, botScore, reachesEnd });
    }
  }
  return intervals;
}

function buildGapPolygonPoints(
  intervals: GapInterval[],
  py: (score: number) => number,
): string | null {
  if (!intervals.length) return null;
  const topPts: Array<[number, number]> = [];
  const botPts: Array<[number, number]> = [];
  for (const seg of intervals) {
    const yt = py(seg.topScore);
    const yb = py(seg.botScore);
    topPts.push([seg.x0, yt], [seg.x1, yt]);
    botPts.push([seg.x0, yb], [seg.x1, yb]);
  }
  return [...topPts, ...botPts.reverse()].map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
}

function Chart({
  edition,
  pinned,
  entries,
  metric,
  labelsMode,
  vendorFiltered,
  allVendorsHidden,
  activeId,
  onActivate,
  onClear,
}: {
  edition: string;
  pinned: boolean;
  entries: LeaderboardEntry[];
  metric: MetricConfig;
  labelsMode: LabelsMode;
  vendorFiltered: boolean;
  allVendorsHidden: boolean;
  activeId: string | null;
  onActivate: (id: string) => void;
  onClear: () => void;
}) {
  const { t } = useLocale();
  const narrow = useIsNarrow();
  const [chartRef, chartSize] = useChartSize<HTMLDivElement>({ w: 1088, h: 460 });

  // Measure the space taken by translated text and wrapping filters. Use document
  // coordinates so scrolling the page never changes the chart's height.
  useLayoutEffect(() => {
    const plot = chartRef.current;
    if (!plot) return;
    const measure = () => {
      const top = Math.round(plot.getBoundingClientRect().top + window.scrollY);
      plot.style.setProperty("--plot-top", `${top}px`);
    };
    const observer = new ResizeObserver(measure);
    document.querySelectorAll(".home-hero, #chart .scatter-toolbar").forEach((el) => observer.observe(el));
    measure();
    return () => observer.disconnect();
  }, [chartRef]);
  const [hover, setHover] = useState<{ entry: ChartPoint; cx: number; cy: number } | null>(null);

  const yAxisWidth = narrow ? 32 : 44;
  // On wide timeline layouts, reserve right margin for Overall / Open end-of-line labels.
  const margin = narrow
    ? { top: 16, right: 12, bottom: 14, left: 0 }
    : { top: 22, right: metric.timeline ? 108 : yAxisWidth, bottom: 14, left: 0 };
  const layout: ChartLayout = {
    plotLeft: margin.left + yAxisWidth,
    plotTop: margin.top,
    plotWidth: Math.max(80, chartSize.w - margin.left - yAxisWidth - margin.right),
    plotHeight: Math.max(80, chartSize.h - margin.top - margin.bottom),
    svgWidth: chartSize.w,
    svgHeight: chartSize.h,
  };
  const plotBottom = layout.plotTop + layout.plotHeight;
  const plotRight = layout.plotLeft + layout.plotWidth;
  const [xMin, xMax] = metric.domain;
  const xNorm = (x: number) =>
    metric.scale === "log"
      ? Math.log(x / xMin) / Math.log(xMax / xMin)
      : (x - xMin) / (xMax - xMin);
  const px = (x: number) => layout.plotLeft + xNorm(x) * layout.plotWidth;
  const py = (score: number) => layout.plotTop + (1 - score / Y_MAX) * layout.plotHeight;
  const yTicks = [0, 20, 40, 60, 80, 100];
  const tickFontSize = narrow ? 9 : 11.5;
  // Keep the full month series and score labels in the tablet layout.
  const dateSize = metric.tickLabels?.length && !narrow
    ? Math.min(tickFontSize, layout.plotWidth / metric.tickLabels.length / 5)
    : tickFontSize;
  const labelScale = metric.timeline && !narrow && layout.plotWidth < 540 ? 0.875 : 1;

  const rawPoints = entries
    .map((e) => ({
      ...e,
      x: metric.value(e),
      score: e.passAt1 * 100,
      fill: vendorColor(e.vendor),
      isOpen: isOpenWeightModel(e),
      releaseDate: metric.timeline ? V2_RELEASE_DATES[e.model] : undefined,
    }))
    .filter(
      (p): p is Omit<typeof p, "x"> & { x: number } =>
        typeof p.x === "number" &&
        Number.isFinite(p.x) &&
        (metric.scale !== "log" || p.x > 0),
    );

  // Frontier models: overall + open-weight stepped frontiers on timeline, Pareto on effort tabs.
  const frontier = bestSoFar(rawPoints);
  const openFrontier = metric.timeline ? bestSoFar(rawPoints.filter((p) => p.isOpen)) : [];
  const sameAsOpenFrontier =
    frontier.length === openFrontier.length &&
    frontier.every((p, i) => p.id === openFrontier[i].id);

  const frontierIds = new Set(frontier.map((p) => p.id));
  const openFrontierIds = new Set(openFrontier.map((p) => p.id));

  // Detect exact (x, score) ties on the overall frontier (e.g. gpt-6.2-astra & gpt-6.2-sol)
  // so both markers are hoverable and the frontier label reflects the tie cleanly.
  const coordGroups = new Map<string, typeof rawPoints>();
  for (const p of rawPoints) {
    const key = `${p.x.toFixed(4)}:${p.score.toFixed(2)}`;
    const list = coordGroups.get(key) ?? [];
    list.push(p);
    coordGroups.set(key, list);
  }

  const points = rawPoints.map((p) => {
    const key = `${p.x.toFixed(4)}:${p.score.toFixed(2)}`;
    const group = coordGroups.get(key)!;
    const idxInGroup = group.findIndex((g) => g.id === p.id);
    const jitterPx =
      metric.timeline && group.length > 1
        ? (idxInGroup - (group.length - 1) / 2) * 5
        : 0;

    const frontierRole: FrontierRole = metric.timeline
      ? openFrontierIds.has(p.id)
        ? "open"
        : frontierIds.has(p.id)
          ? "overall"
          : null
      : null;

    const isGpt62Tie = Boolean(
      metric.timeline &&
      group.length === 2 &&
      group[0].model.startsWith("gpt-6.2-") &&
      group[1].model.startsWith("gpt-6.2-") &&
      group.some((g) => frontierIds.has(g.id)),
    );
    const mergedIntoTieLabel = isGpt62Tie && !frontierIds.has(p.id);

    let displayText = p.model;
    let showEffort = !metric.timeline;
    if (metric.timeline && frontierRole) {
      if (isGpt62Tie) {
        displayText = narrow ? "gpt-6.2-astra/sol" : `gpt-6.2-astra / sol · ${p.score.toFixed(0)}%`;
      } else {
        displayText = narrow ? p.model : `${p.model} · ${p.score.toFixed(1)}%`;
      }
      showEffort = false;
    } else if (metric.timeline) {
      displayText = narrow ? p.model : `${p.model} (${p.score.toFixed(1)}%)`;
      showEffort = false;
    }

    return {
      ...p,
      jitterPx,
      frontierRole,
      mergedIntoTieLabel,
      displayText,
      showEffort,
    };
  });

  const caption = narrow || metric.timeline
    ? null
    : captionSpot(
        t.moreEfficient,
        layout,
        points.map((p) => ({ x: px(p.x), y: py(p.score) })),
        metric.captionAt != null ? py(metric.captionAt) - 14 : layout.plotTop + 4,
        metric.captionCorner,
      );

  const frontierPath =
    metric.timeline && !sameAsOpenFrontier
      ? stepFrontierPath(frontier, px, py, plotRight)
      : null;
  const openFrontierPath = metric.timeline
    ? stepFrontierPath(openFrontier, px, py, plotRight)
    : null;

  const gapIntervals =
    metric.timeline && !sameAsOpenFrontier
      ? computeGapIntervals(frontier, openFrontier, px, plotRight)
      : [];
  const gapPolygon = buildGapPolygonPoints(gapIntervals, py);

  const frontierRects: Rect[] = metric.timeline
    ? [
        ...(sameAsOpenFrontier ? [] : stepFrontierRects(frontier, px, py, plotRight)),
        ...stepFrontierRects(openFrontier, px, py, plotRight),
      ]
    : [];

  const showFilteredLabels = vendorFiltered && points.length <= 8;

  const labelMode = (p: (typeof points)[number]): LabelMode => {
    if (p.id === activeId) return "auto";
    if (labelsMode === "off" || p.mergedIntoTieLabel) return "hidden";
    if (metric.timeline) {
      if (frontierIds.has(p.id) || openFrontierIds.has(p.id)) return "stepFrontier";
      return labelsMode === "all" || showFilteredLabels ? "fit" : "hidden";
    }
    if (frontierIds.has(p.id)) return "fit";
    return labelsMode === "all" || showFilteredLabels ? "fit" : "hidden";
  };

  const modes = points.map(labelMode);
  const rank = (i: number) => {
    const m = modes[i];
    if (m === "auto") return 0;
    if (m === "stepFrontier") return 1;
    if (frontierIds.has(points[i].id) || openFrontierIds.has(points[i].id)) return 2;
    if (m === "fit") return 3;
    return 4;
  };
  const order = points
    .map((_, i) => i)
    .sort((a, b) => rank(a) - rank(b) || points[b].score - points[a].score);
  const ordered = placeLabels(
    order.map((i) => ({ ...points[i], labelMode: modes[i] })),
    metric,
    layout,
    narrow,
    [
      ...(caption ? [caption.rect] : []),
      ...frontierRects,
    ],
    labelScale,
  );
  const placements: LabelPlacement[] = [];
  order.forEach((i, k) => {
    placements[i] = ordered[k];
  });
  const data: ChartPoint[] = points.map((p, i) => ({ ...p, ...placements[i] }));
  // Draw non-frontier dots first, then overall frontier, then open-weight frontier on top.
  const drawn = [...data].sort((a, b) => {
    const ra = a.frontierRole === "open" ? 2 : a.frontierRole === "overall" ? 1 : 0;
    const rb = b.frontierRole === "open" ? 2 : b.frontierRole === "overall" ? 1 : 0;
    return ra - rb || a.score - b.score;
  });

  // Right-edge end-of-line score labels on desktop timeline
  const lastOverall = frontier.length ? frontier[frontier.length - 1] : null;
  const lastOpen = openFrontier.length ? openFrontier[openFrontier.length - 1] : null;
  let endOverallY = lastOverall ? py(lastOverall.score) : 0;
  let endOpenY = lastOpen ? py(lastOpen.score) : 0;
  if (lastOverall && lastOpen && !sameAsOpenFrontier && Math.abs(endOpenY - endOverallY) < 14) {
    const mid = (endOverallY + endOpenY) / 2;
    endOverallY = mid - 7;
    endOpenY = mid + 7;
  }

  const activeEntry = activeId ? data.find((d) => d.id === activeId) : undefined;
  const floatingTip = !narrow ? hover : null;
  const tipFlipX = floatingTip ? floatingTip.cx > layout.svgWidth * 0.62 : false;
  const tipFlipY = floatingTip ? floatingTip.cy < 190 : false;

  function clearAll() {
    setHover(null);
    onClear();
  }

  return (
    <>
      <div
        ref={chartRef}
        className="scatter-plot relative cursor-default"
        onClick={clearAll}
      >
        {caption && (
          <div
            className="pointer-events-none absolute z-[1] hidden items-center gap-1.5 text-accent-ink sm:flex"
            style={
              caption.corner === "left"
                ? { left: caption.rect.x, top: caption.rect.y }
                : { right: layout.svgWidth - plotRight + CAPTION_INSET, top: caption.rect.y }
            }
            aria-hidden="true"
          >
            <svg width="24" height="24" viewBox="0 0 14 14" fill="none" className="-mt-px">
              <path
                d="M11.5 11.5L3.5 3.5M3.5 3.5H8M3.5 3.5V8"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span className="text-sm font-medium">
              {t.moreEfficient}
            </span>
          </div>
        )}
        {allVendorsHidden && (
          <div className="pointer-events-none absolute inset-0 z-[1] flex items-center justify-center">
            <span className="plot-empty">
              {t.chartEmptyCompanies}
            </span>
          </div>
        )}
        <svg
          width={layout.svgWidth}
          height={layout.svgHeight}
          className="block overflow-visible"
          role="img"
          fontSize={narrow ? 8.5 : `calc(var(--plot-note) * ${labelScale})`}
          aria-label={t[metric.axisLabelKey]}
        >
          {/* Shaded Closed-vs-Open frontier gap band */}
          {gapPolygon && (
            <polygon
              data-frontier="gap-band"
              points={gapPolygon}
              fill="var(--cfe-soft)"
              fillOpacity={0.72}
            />
          )}

          {/* Grid */}
          {metric.ticks.map((tv) => (
            <line
              key={`gx-${tv}`}
              x1={px(tv)}
              y1={layout.plotTop}
              x2={px(tv)}
              y2={plotBottom}
              stroke="var(--cfe-line)"
              strokeDasharray="2 3"
            />
          ))}
          {yTicks.map((tv) => (
            <line
              key={`gy-${tv}`}
              x1={layout.plotLeft}
              y1={py(tv)}
              x2={plotRight}
              y2={py(tv)}
              stroke="var(--cfe-line)"
              strokeDasharray="2 3"
            />
          ))}
          {/* Axes */}
          <line
            x1={layout.plotLeft}
            y1={layout.plotTop}
            x2={layout.plotLeft}
            y2={plotBottom}
            stroke="var(--plot-axis)"
          />
          <line
            x1={layout.plotLeft}
            y1={plotBottom}
            x2={plotRight}
            y2={plotBottom}
            stroke="var(--plot-axis)"
          />
          {metric.ticks.map((tv) => (
            <g key={`tx-${tv}`}>
              <line x1={px(tv)} y1={plotBottom} x2={px(tv)} y2={plotBottom + 5} stroke="var(--plot-axis)" />
              {!metric.tickLabels && (
                <text
                  x={px(tv)}
                  y={plotBottom + 8}
                  dy={narrow ? 0 : 3}
                  textAnchor="middle"
                  dominantBaseline="hanging"
                  fill="var(--cfe-quiet)"
                  fontSize={tickFontSize}
                  fontFamily="var(--font-data)"
                >
                  {metric.format(tv)}
                </text>
              )}
            </g>
          ))}
          {metric.tickLabels
            ?.filter((_, i, all) => !narrow || all.length <= 5 || i % 2 === 0)
            .map((label) => (
              <text
                key={`tl-${label.at}`}
                x={px(label.at)}
                y={plotBottom + 8}
                dy={narrow ? 0 : 3}
                textAnchor="middle"
                dominantBaseline="hanging"
                fill="var(--cfe-quiet)"
                fontSize={dateSize}
                fontFamily="var(--font-data)"
              >
                {label.text}
              </text>
            ))}
          {yTicks.map((tv) => (
            <g key={`ty-${tv}`}>
              <line x1={layout.plotLeft - 5} y1={py(tv)} x2={layout.plotLeft} y2={py(tv)} stroke="var(--plot-axis)" />
              <text
                x={layout.plotLeft - 8}
                y={py(tv)}
                textAnchor="end"
                dominantBaseline="central"
                fill="var(--cfe-quiet)"
                fontSize={tickFontSize}
                fontFamily="var(--font-data)"
              >
                {tv}%
              </text>
            </g>
          ))}
          <g className="plot-axis-titles">
            <text x={layout.plotLeft} y={-14}>{t.colPassAt1}</text>
            <text x={plotRight} y={-14} textAnchor="end">{t[metric.axisLabelKey]}</text>
          </g>

          {/* Stepped Frontier Lines */}
          {frontierPath && (
            <path
              data-frontier="overall"
              d={frontierPath}
              fill="none"
              stroke="var(--plot-overall)"
              strokeWidth={1.6}
              strokeDasharray="6 5"
            />
          )}
          {openFrontierPath && (
            <path
              data-frontier="open-weight"
              d={openFrontierPath}
              fill="none"
              stroke="var(--cfe-accent)"
              strokeWidth={2.3}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Right-edge end-of-line labels */}
          {metric.timeline && !narrow && lastOverall && !sameAsOpenFrontier && (
            <text
              x={plotRight + 8}
              y={endOverallY}
              dominantBaseline="central"
              fill="var(--plot-overall)"
              fontSize={11.5}
              fontWeight={600}
              fontFamily="var(--font-data)"
            >
              {t.endOverall.replace("{score}", `${lastOverall.score.toFixed(1)}%`)}
            </text>
          )}
          {metric.timeline && !narrow && lastOpen && (
            <text
              x={plotRight + 8}
              y={endOpenY}
              dominantBaseline="central"
              fill="var(--cfe-accent)"
              fontSize={11.5}
              fontWeight={600}
              fontFamily="var(--font-data)"
            >
              {t.endOpen.replace("{score}", `${lastOpen.score.toFixed(1)}%`)}
            </text>
          )}

          {/* Dots */}
          {drawn.map((p) => (
            <Dot
              key={p.id}
              cx={px(p.x) + p.jitterPx}
              cy={py(p.score)}
              payload={p}
              timeline={Boolean(metric.timeline)}
              activeId={activeId}
              hovered={hover?.entry.id === p.id}
              compact={narrow}
              onActivate={onActivate}
              onHover={setHover}
            />
          ))}
        </svg>
        {floatingTip && (
          <div
            className="pointer-events-none absolute z-10"
            style={{
              left: floatingTip.cx,
              top: floatingTip.cy,
              transform: `translate(${tipFlipX ? "calc(-100% - 14px)" : "14px"}, ${tipFlipY ? "14px" : "-100%"})`,
            }}
          >
            <ChartTooltip entry={floatingTip.entry} edition={edition} pinned={pinned} />
          </div>
        )}
      </div>
      {narrow && activeEntry && (
        <div className="mt-4">
          <ChartTooltip entry={activeEntry} edition={edition} pinned={pinned} />
        </div>
      )}
    </>
  );
}

interface DotProps {
  cx?: number;
  cy?: number;
  payload?: ChartPoint;
  timeline?: boolean;
  activeId?: string | null;
  hovered?: boolean;
  compact?: boolean;
  onActivate?: (id: string) => void;
  onHover?: (next: { entry: ChartPoint; cx: number; cy: number } | null) => void;
}

function Dot({
  cx = 0,
  cy = 0,
  payload,
  timeline = false,
  activeId,
  hovered = false,
  compact = false,
  onActivate,
  onHover,
}: DotProps) {
  const color = payload?.fill ?? "var(--cfe-accent)";
  const dimmed = activeId != null && payload?.id !== activeId;
  const focused = activeId != null && payload?.id === activeId;
  const displayText = payload?.displayText ?? payload?.model ?? "";
  const anchor = payload?.anchor ?? "start";
  const lx = cx + (payload?.labelDx ?? (compact ? 8 : 10));
  const ly = cy + (payload?.labelDy ?? 3);

  const isOpen = Boolean(payload?.isOpen);
  const role = payload?.frontierRole ?? null;
  const baseR = focused || hovered ? (compact ? 5.5 : 6.5) : compact ? 4.5 : 5.2;
  const r = role === "open" ? baseR + 1.4 : role === "overall" ? baseR + 1.1 : baseR;

  const effortSize = compact ? 7.5 : 10;
  const effortGap = compact ? COMPACT_EFFORT_GAP : EFFORT_LABEL_GAP;

  const labelFill = timeline
    ? role === "open"
      ? "var(--cfe-accent)"
      : role === "overall"
        ? "var(--cfe-ink)"
        : "var(--cfe-muted)"
    : `color-mix(in srgb, ${color} 55%, var(--cfe-ink))`;
  const labelWeight = timeline && !role ? 500 : 600;

  return (
    <g
      data-model-id={payload?.id}
      data-release-date={payload?.releaseDate}
      opacity={dimmed ? 0.18 : 1}
      style={{ transition: "opacity 120ms ease", cursor: "pointer" }}
      onClick={(e) => {
        e.stopPropagation();
        if (payload?.id) {
          onActivate?.(payload.id);
          onHover?.({ entry: payload, cx, cy });
        }
      }}
      onMouseEnter={() => {
        if (payload) onHover?.({ entry: payload, cx, cy });
      }}
      onMouseLeave={() => onHover?.(null)}
    >
      {/* Larger hit target than the visible marker. */}
      <circle cx={cx} cy={cy} r={16} fill="transparent" />
      {payload?.leader && !payload.hidden && (
        <line
          x1={cx + (payload.leader.dx / Math.hypot(payload.leader.dx, payload.leader.dy)) * (r + 2)}
          y1={cy + (payload.leader.dy / Math.hypot(payload.leader.dx, payload.leader.dy)) * (r + 2)}
          x2={cx + payload.leader.dx}
          y2={cy + payload.leader.dy}
          stroke="var(--plot-axis)"
          strokeWidth={1}
        />
      )}
      {(focused || hovered) && (
        <circle cx={cx} cy={cy} r={r + 4} fill={color} fillOpacity={0.24} pointerEvents="none" />
      )}
      <circle
        cx={cx}
        cy={cy}
        r={r}
        fill={color}
        stroke={
          timeline && role === "open"
            ? "var(--cfe-accent)"
            : timeline && role === "overall"
              ? "var(--plot-overall)"
              : "var(--cfe-surface)"
        }
        strokeWidth={timeline && role ? 1.8 : 1.4}
      />
      {timeline && isOpen && (
        <circle cx={cx} cy={cy} r={compact ? 1.6 : 2.1} fill="var(--cfe-surface)" />
      )}
      {!payload?.hidden && (
        <text
          x={lx}
          y={ly}
          textAnchor={anchor}
          fill={labelFill}
          stroke="var(--cfe-surface)"
          strokeWidth={3.5}
          strokeLinejoin="round"
          paintOrder="stroke"
          fontFamily="var(--font-data)"
          fontWeight={labelWeight}
        >
          {displayText}
          {payload?.showEffort && payload?.effort && (
            <tspan dx={effortGap} fillOpacity={0.78} fontSize={effortSize}>
              {payload.effort.toUpperCase()}
            </tspan>
          )}
        </text>
      )}
    </g>
  );
}

function ChartTooltip({
  entry: e,
  edition,
  pinned,
}: {
  entry: ChartPoint;
  edition: string;
  pinned: boolean;
}) {
  const { t } = useLocale();
  const hrefFor = usePageHref();
  const logo = vendorLogo(e.vendor);
  return (
    <div className="plot-tooltip" role="tooltip">
      <div className="flex items-center gap-1.5">
        {logo ? (
          <img src={logo} alt={e.vendor} className="size-4 rounded-sm bg-white p-0.5" />
        ) : (
          <span className="size-1.5 rounded-full" style={{ background: e.fill }} />
        )}
        <a
          href={hrefFor(modelPath(e.id, edition, pinned))}
          className="pointer-events-auto font-semibold underline-offset-2 hover:underline"
        >
          {e.model}
        </a>
        {e.effort && (
          <span className="plot-effort">[{e.effort}]</span>
        )}
      </div>
      <dl>
        <dt>{t.tipPassAt1}</dt>
        <dd>{formatPassRate(e.passAt1)}</dd>
        <dt>{t.tipSpecScore}</dt>
        <dd>{formatPercent(e.specScore)}</dd>
        <dt>{t.tipOutTokens}</dt>
        <dd>{formatTokens(e.avgOutputTokens)}</dd>
        <dt>{t.tipAvgSteps}</dt>
        <dd>{e.avgSteps}</dd>
        <dt>{t.tipAvgTime}</dt>
        <dd>{formatMinutes(e.avgMinutes)}</dd>
        <dt>{t.tipEstCost}</dt>
        <dd>
          {e.avgCostUsd == null ? "—" : `$${e.avgCostUsd.toFixed(2)}`}
        </dd>
        {e.releaseDate && (
          <>
            <dt>{t.tipReleased}</dt>
            <dd>{e.releaseDate}</dd>
          </>
        )}
      </dl>
    </div>
  );
}
