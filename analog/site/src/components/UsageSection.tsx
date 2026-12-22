import { useMemo, useState, type ReactNode } from "react";
import ConfigProvider from "antd/es/config-provider";
import Tabs from "antd/es/tabs";
import theme from "antd/es/theme";
import { controlTheme, foundations } from "../design-system/foundations";
import "./scatter-toolbar.css";
import "./usage-toolbar.css";
import { formatCount, vendorColor, vendorLogo } from "../lib/format";
import { useLocale, type Messages } from "../lib/i18n";
import type { CostBreakdown, LeaderboardEntry, TokenBreakdown } from "../lib/types";
import { useIsNarrow } from "../lib/useMediaQuery";
import { useChartSize } from "../lib/useChartSize";
import { defaultVisibleIds } from "../lib/models";
import ModelBarChartTick from "./ModelBarChartTick";
import ModelFilter from "./ModelFilter";
import ModelRowChartTick from "./ModelRowChartTick";
import SectionHeading from "./SectionHeading";

type UsageView = "cost" | "tokens" | "cache";
type BreakdownKey = keyof CostBreakdown;
type Breakdown = CostBreakdown | TokenBreakdown;

const VIEWS: Array<{
  id: UsageView;
  labelKey: keyof Messages;
  shortLabelKey: keyof Messages;
  subtitleKey: keyof Messages;
}> = [
  {
    id: "cost",
    labelKey: "costBreakdownTitle",
    shortLabelKey: "costBreakdownTab",
    subtitleKey: "costBreakdownSubtitle",
  },
  {
    id: "tokens",
    labelKey: "tokenBreakdownTitle",
    shortLabelKey: "tokenBreakdownTab",
    subtitleKey: "tokenBreakdownSubtitle",
  },
  {
    id: "cache",
    labelKey: "cachedInputShareTitle",
    shortLabelKey: "cachedInputShareTab",
    subtitleKey: "cachedInputShareSubtitle",
  },
];

const SEGMENTS: Array<{
  key: BreakdownKey;
  labelKey: keyof Messages;
  color: string;
}> = [
  { key: "input", labelKey: "costInput", color: "var(--cost-input)" },
  {
    key: "cachedInput",
    labelKey: "costCachedInput",
    color: "var(--cost-cached-input)",
  },
  { key: "output", labelKey: "costOutput", color: "var(--cost-output)" },
  {
    key: "reasoning",
    labelKey: "costReasoning",
    color: "var(--cost-reasoning)",
  },
  {
    key: "cacheWrite",
    labelKey: "costCacheWrite",
    color: "var(--cost-cache-write)",
  },
];

function initialView(): UsageView {
  const param = new URLSearchParams(location.search).get("usage");
  return VIEWS.some((view) => view.id === param) ? (param as UsageView) : "cost";
}

const AXIS_LABEL_STYLE = {
  fill: "var(--color-faint)",
  fontSize: 11,
  fontFamily: "var(--font-data)",
} as const;

/** A model's stacked bar, normalized for the hand-rolled SVG charts. */
type BarRow = {
  id: string;
  model: string;
  effort: string | null;
  color: string;
  logo: string | null;
  values: number[];
  total: number;
};

export default function UsageSection({
  entries,
  visibleIds,
  onVisibleIdsChange,
  activeId,
  onActivate,
  onClear,
}: {
  entries?: LeaderboardEntry[];
  visibleIds: Set<string> | null;
  onVisibleIdsChange: (next: Set<string> | null) => void;
  activeId: string | null;
  onActivate: (id: string) => void;
  onClear: () => void;
}) {
  const { t } = useLocale();
  const { token } = theme.useToken();
  const toolbarTheme = useMemo(() => controlTheme(foundations(token)), [token]);
  const [viewId, setViewId] = useState<UsageView>(initialView);
  const view = VIEWS.find((candidate) => candidate.id === viewId)!;
  const visible = entries?.filter((entry) =>
    (visibleIds ?? defaultVisibleIds(entries)).has(entry.id),
  );

  return (
    <section>
      <SectionHeading title={t.usageTitle} subtitle={t[view.subtitleKey]} />
      <ConfigProvider theme={toolbarTheme}>
        <div className="usage-toolbar">
          <Tabs
            activeKey={viewId}
            animated={{ inkBar: true, tabPane: false }}
            onChange={(key) => setViewId(key as UsageView)}
            items={VIEWS.map((candidate) => ({
              key: candidate.id,
              label: (
                <>
                  <span className="sm:hidden">{t[candidate.shortLabelKey]}</span>
                  <span className="hidden sm:inline">{t[candidate.labelKey]}</span>
                </>
              ),
            }))}
          />
          {entries && (
            <div className="scatter-models">
              <ModelFilter
                entries={entries}
                selected={visibleIds}
                onChange={onVisibleIdsChange}
              />
            </div>
          )}
        </div>
      </ConfigProvider>
      {viewId !== "cache" && <SegmentLegend />}
      {visible ? (
        visible.length === 0 ? (
          <p className="py-12 text-center font-data text-[12px] text-muted">
            {t.noModelsSelected}
          </p>
        ) : viewId === "cache" ? (
          <CachedInputShareChart
            entries={visible}
            activeId={activeId}
            onActivate={onActivate}
            onClear={onClear}
          />
        ) : (
          <StackedBreakdownChart
            entries={visible}
            view={viewId}
            activeId={activeId}
            onActivate={onActivate}
            onClear={onClear}
          />
        )
      ) : (
        <ChartSkeleton />
      )}
    </section>
  );
}

function SegmentLegend() {
  const { t } = useLocale();
  return (
    <div className="mb-3 flex flex-wrap gap-x-4 gap-y-2">
      {SEGMENTS.map((segment) => (
        <div
          key={segment.key}
          className="flex items-center gap-1.5 font-data text-[10px] text-muted sm:text-[11px]"
        >
          <span className="size-2.5" style={{ background: segment.color }} aria-hidden="true" />
          <span>{t[segment.labelKey]}</span>
        </div>
      ))}
    </div>
  );
}

function StackedBreakdownChart({
  entries,
  view,
  activeId,
  onActivate,
  onClear,
}: {
  entries: LeaderboardEntry[];
  view: "cost" | "tokens";
  activeId: string | null;
  onActivate: (id: string) => void;
  onClear: () => void;
}) {
  const { t } = useLocale();
  const narrow = useIsNarrow();
  const rows: BarRow[] = entries
    .filter((entry) => view !== "cost" || entry.avgCostUsd != null)
    .map((entry) => {
      const breakdown =
        view === "cost" ? entry.avgCostBreakdownUsd : entry.avgTokenBreakdown;
      return {
        id: entry.id,
        model: entry.model,
        effort: entry.effort,
        color: vendorColor(entry.vendor),
        logo: vendorLogo(entry.vendor),
        values: SEGMENTS.map((segment) => breakdown[segment.key]),
        total: totalBreakdown(breakdown),
      };
    })
    .sort(
      (a, b) =>
        b.total - a.total ||
        a.model.localeCompare(b.model) ||
        (a.effort ?? "").localeCompare(b.effort ?? ""),
    );
  const highestTotal = Math.max(...rows.map((row) => row.total), 0);
  const axisMax = niceAxisMaximum(highestTotal * 1.08);
  const axisLabel = view === "cost" ? t.axisCostPerTask : t.axisTokensPerTask;
  const ariaLabel = view === "cost" ? t.costBreakdownTitle : t.tokenBreakdownTitle;
  const formatAxis = view === "cost" ? formatAxisCost : formatAxisTokens;
  const segmentColors = (_row: BarRow, j: number) => SEGMENTS[j].color;
  const yAxisWidth = view === "cost" ? 68 : 74;

  const tooltip = (row: BarRow) => <BreakdownTooltip row={row} view={view} />;

  return narrow ? (
    <StackedRows
      rows={rows}
      segmentColors={segmentColors}
      axisMax={axisMax}
      formatAxis={formatAxis}
      axisLabel={axisLabel}
      ariaLabel={ariaLabel}
      renderTooltip={tooltip}
      activeId={activeId}
      onActivate={onActivate}
      onClear={onClear}
    />
  ) : (
    <StackedBars
      rows={rows}
      segmentColors={segmentColors}
      axisMax={axisMax}
      formatAxis={formatAxis}
      axisLabel={axisLabel}
      ariaLabel={ariaLabel}
      renderTooltip={tooltip}
      yAxisWidth={yAxisWidth}
      activeId={activeId}
      onActivate={onActivate}
      onClear={onClear}
    />
  );
}

type Hover = { id: string; x: number; y: number } | null;

/** Desktop: vertical stacked bars with rotated model labels below the axis. */
function StackedBars({
  rows,
  segmentColors,
  axisMax,
  yTicks,
  formatAxis,
  axisLabel,
  ariaLabel,
  renderTooltip,
  yAxisWidth,
  fillOpacity = 1,
  activeId,
  onActivate,
  onClear,
}: {
  rows: BarRow[];
  segmentColors: (row: BarRow, segmentIndex: number) => string;
  axisMax: number;
  yTicks?: number[];
  formatAxis: (v: number) => string;
  axisLabel: string;
  ariaLabel: string;
  renderTooltip: (row: BarRow) => ReactNode;
  yAxisWidth: number;
  fillOpacity?: number;
  activeId: string | null;
  onActivate: (id: string) => void;
  onClear: () => void;
}) {
  const [wrapRef, wrapSize] = useChartSize<HTMLDivElement>({ w: 960, h: 620 });
  const [hover, setHover] = useState<Hover>(null);
  const width = Math.max(960, wrapSize.w);
  const height = 620;
  const plotLeft = 48 + yAxisWidth;
  const plotTop = 6;
  const plotBottom = height - 170;
  const plotRight = width - 8;
  const plotHeight = plotBottom - plotTop;
  const plotWidth = plotRight - plotLeft;
  const band = plotWidth / Math.max(rows.length, 1);
  const ticks = yTicks ?? [0, 1, 2, 3, 4].map((i) => (axisMax * i) / 4);
  const dataById = new Map(rows.map((row) => [row.id, row]));

  const trackHover = (event: React.MouseEvent, row: BarRow) => {
    const box = wrapRef.current!.getBoundingClientRect();
    setHover({ id: row.id, x: event.clientX - box.left, y: event.clientY - box.top });
  };
  const hoverIndex = hover ? rows.findIndex((row) => row.id === hover.id) : -1;
  const hoverRow = hover ? dataById.get(hover.id) : undefined;

  return (
    <div className="overflow-x-auto pb-1" onClick={onClear}>
      <div
        ref={wrapRef}
        className="relative h-[620px] min-w-[960px] font-data"
        role="img"
        aria-label={ariaLabel}
      >
        <svg width={width} height={height} className="block">
          {/* Horizontal gridlines */}
          {ticks.map((tv) => (
            <line
              key={`g-${tv}`}
              x1={plotLeft}
              y1={plotBottom - (tv / axisMax) * plotHeight}
              x2={plotRight}
              y2={plotBottom - (tv / axisMax) * plotHeight}
              stroke="var(--color-line-soft)"
              strokeDasharray="2 5"
            />
          ))}
          {/* Y axis */}
          <line x1={plotLeft} y1={plotTop} x2={plotLeft} y2={plotBottom} stroke="var(--color-faint)" />
          {ticks.map((tv) => (
            <text
              key={`ty-${tv}`}
              x={plotLeft - 8}
              y={plotBottom - (tv / axisMax) * plotHeight}
              textAnchor="end"
              dominantBaseline="central"
              fill="var(--color-faint)"
              fontSize={10}
              fontFamily="var(--font-data)"
            >
              {formatAxis(tv)}
            </text>
          ))}
          {/* X axis */}
          <line x1={plotLeft} y1={plotBottom} x2={plotRight} y2={plotBottom} stroke="var(--color-faint)" />
          {/* Rotated axis title, centered on the plot area */}
          <text
            x={Math.max(14, plotLeft * 0.42)}
            y={plotTop + plotHeight / 2}
            transform={`rotate(-90 ${Math.max(14, plotLeft * 0.42)} ${plotTop + plotHeight / 2})`}
            textAnchor="middle"
            dominantBaseline="central"
            {...AXIS_LABEL_STYLE}
            pointerEvents="none"
          >
            {axisLabel}
          </text>
          {/* Hover cursor highlight */}
          {hoverIndex >= 0 && (
            <rect
              x={plotLeft + band * hoverIndex}
              y={plotTop}
              width={band}
              height={plotHeight}
              fill="var(--color-raised)"
              fillOpacity={0.4}
              pointerEvents="none"
            />
          )}
          {/* Bars */}
          {rows.map((row, i) => {
            const barX = plotLeft + band * i + (band - 30) / 2;
            const selected = activeId === row.id;
            const dimmed = activeId != null && !selected;
            let y = plotBottom;
            return (
              <g key={row.id}>
                {row.values.map((value, j) => {
                  const h = (value / axisMax) * plotHeight;
                  y -= h;
                  return (
                    <rect
                      key={j}
                      x={barX}
                      y={y}
                      width={30}
                      height={h}
                      fill={segmentColors(row, j)}
                      fillOpacity={dimmed ? 0.16 : fillOpacity}
                      stroke={selected ? "var(--color-ink)" : "black"}
                      strokeWidth={selected ? 0.75 : 0.5}
                    />
                  );
                })}
              </g>
            );
          })}
          {/* Model labels */}
          {rows.map((row, i) => (
            <ModelBarChartTick
              key={row.id}
              x={plotLeft + band * i + band / 2}
              y={plotBottom + 6}
              payload={{ value: row.id }}
              dataById={dataById}
              activeId={activeId}
              onActivate={onActivate}
            />
          ))}
          {/* Band hit targets */}
          {rows.map((row, i) => (
            <rect
              key={`hit-${row.id}`}
              x={plotLeft + band * i}
              y={plotTop}
              width={band}
              height={plotHeight}
              fill="transparent"
              className="cursor-pointer"
              onMouseMove={(event) => trackHover(event, row)}
              onMouseLeave={() => setHover(null)}
              onClick={(event) => {
                event.stopPropagation();
                onActivate(row.id);
              }}
            />
          ))}
        </svg>
        {hover && hoverRow && (
          <div
            className="pointer-events-none absolute z-10"
            style={{
              left: hover.x,
              top: hover.y,
              transform:
                hover.x > plotLeft + plotWidth * 0.6
                  ? "translate(calc(-100% - 14px), -100%)"
                  : "translate(14px, -100%)",
            }}
          >
            {renderTooltip(hoverRow)}
          </div>
        )}
      </div>
    </div>
  );
}

/** Mobile: horizontal stacked bars with model labels above each row. */
function StackedRows({
  rows,
  segmentColors,
  axisMax,
  xTicks,
  formatAxis,
  axisLabel,
  ariaLabel,
  renderTooltip,
  fillOpacity = 1,
  activeId,
  onActivate,
  onClear,
}: {
  rows: BarRow[];
  segmentColors: (row: BarRow, segmentIndex: number) => string;
  axisMax: number;
  xTicks?: number[];
  formatAxis: (v: number) => string;
  axisLabel: string;
  ariaLabel: string;
  renderTooltip: (row: BarRow) => ReactNode;
  fillOpacity?: number;
  activeId: string | null;
  onActivate: (id: string) => void;
  onClear: () => void;
}) {
  const height = mobileChartHeight(rows.length);
  const [wrapRef, wrapSize] = useChartSize<HTMLDivElement>({ w: 360, h: height });
  const [hover, setHover] = useState<Hover>(null);
  const width = wrapSize.w;
  const plotTop = 28;
  const plotBottom = height - 8 - 56;
  const plotLeft = 0;
  const plotRight = width - 8;
  const plotHeight = plotBottom - plotTop;
  const plotWidth = plotRight - plotLeft;
  const band = plotHeight / Math.max(rows.length, 1);
  const ticks = xTicks ?? [0, 1, 2, 3, 4].map((i) => (axisMax * i) / 4);
  const dataById = new Map(rows.map((row) => [row.id, row]));

  const trackHover = (event: React.MouseEvent, row: BarRow) => {
    const box = wrapRef.current!.getBoundingClientRect();
    setHover({ id: row.id, x: event.clientX - box.left, y: event.clientY - box.top });
  };
  const hoverIndex = hover ? rows.findIndex((row) => row.id === hover.id) : -1;
  const hoverRow = hover ? dataById.get(hover.id) : undefined;

  return (
    <div className="pb-1" onClick={onClear}>
      <div
        ref={wrapRef}
        className="relative font-data"
        style={{ height }}
        role="img"
        aria-label={ariaLabel}
      >
        <svg width={width} height={height} className="block">
          {/* Vertical gridlines */}
          {ticks.map((tv) => (
            <line
              key={`g-${tv}`}
              x1={plotLeft + (tv / axisMax) * plotWidth}
              y1={plotTop}
              x2={plotLeft + (tv / axisMax) * plotWidth}
              y2={plotBottom}
              stroke="var(--color-line-soft)"
              strokeDasharray="2 5"
            />
          ))}
          {/* X axis */}
          <line x1={plotLeft} y1={plotBottom} x2={plotRight} y2={plotBottom} stroke="var(--color-faint)" />
          {ticks.map((tv) => (
            <text
              key={`tx-${tv}`}
              x={plotLeft + (tv / axisMax) * plotWidth}
              y={plotBottom + 8}
              textAnchor="middle"
              dominantBaseline="hanging"
              fill="var(--color-faint)"
              fontSize={10}
              fontFamily="var(--font-data)"
            >
              {formatAxis(tv)}
            </text>
          ))}
          <text
            x={plotLeft + plotWidth / 2}
            y={plotBottom + 40}
            textAnchor="middle"
            {...AXIS_LABEL_STYLE}
          >
            {axisLabel}
          </text>
          {/* Hover cursor highlight */}
          {hoverIndex >= 0 && (
            <rect
              x={plotLeft}
              y={plotTop + band * hoverIndex}
              width={plotWidth}
              height={band}
              fill="var(--color-raised)"
              fillOpacity={0.4}
              pointerEvents="none"
            />
          )}
          {/* Bars */}
          {rows.map((row, i) => {
            const barY = plotTop + band * i + (band - 18) / 2;
            const selected = activeId === row.id;
            const dimmed = activeId != null && !selected;
            let x = plotLeft;
            return (
              <g key={row.id}>
                {row.values.map((value, j) => {
                  const w = (value / axisMax) * plotWidth;
                  const el = (
                    <rect
                      key={j}
                      x={x}
                      y={barY}
                      width={w}
                      height={18}
                      fill={segmentColors(row, j)}
                      fillOpacity={dimmed ? 0.16 : fillOpacity}
                      stroke={selected ? "var(--color-ink)" : "black"}
                      strokeWidth={selected ? 0.75 : 0.5}
                    />
                  );
                  x += w;
                  return el;
                })}
              </g>
            );
          })}
          {/* Row labels */}
          {rows.map((row, i) => (
            <ModelRowChartTick
              key={row.id}
              y={plotTop + band * i + band / 2}
              payload={{ value: row.id }}
              dataById={dataById}
              activeId={activeId}
              onActivate={onActivate}
            />
          ))}
          {/* Row hit targets */}
          {rows.map((row, i) => (
            <rect
              key={`hit-${row.id}`}
              x={plotLeft}
              y={plotTop + band * i}
              width={plotWidth}
              height={band}
              fill="transparent"
              className="cursor-pointer"
              onMouseMove={(event) => trackHover(event, row)}
              onMouseLeave={() => setHover(null)}
              onClick={(event) => {
                event.stopPropagation();
                onActivate(row.id);
              }}
            />
          ))}
        </svg>
        {hover && hoverRow && (
          <div
            className="pointer-events-none absolute z-10"
            style={{ left: hover.x, top: hover.y, transform: "translate(14px, -100%)" }}
          >
            {renderTooltip(hoverRow)}
          </div>
        )}
      </div>
    </div>
  );
}

function BreakdownTooltip({
  row,
  view,
}: {
  row: BarRow;
  view: "cost" | "tokens";
}) {
  const { t } = useLocale();
  const formatValue = view === "cost" ? formatCost : formatTokenValue;

  return (
    <div className="min-w-52 border border-line bg-raised px-3 py-2.5 shadow-xl">
      <ModelTooltipTitle datum={row} />
      <dl className="mt-2 grid grid-cols-[auto_auto_auto] gap-x-3 gap-y-1 font-data text-[10px] text-muted">
        {SEGMENTS.map((segment, j) => {
          const value = row.values[j];
          return (
            <div key={segment.key} className="col-span-3 grid grid-cols-subgrid items-center">
              <dt className="flex items-center gap-1.5">
                <span className="size-2" style={{ background: segment.color }} aria-hidden="true" />
                {t[segment.labelKey]}
              </dt>
              <dd className="text-right text-ink">{formatValue(value)}</dd>
              <dd className="text-right text-faint">{formatShare(value, row.total)}</dd>
            </div>
          );
        })}
        <div className="col-span-3 mt-1 grid grid-cols-subgrid border-t border-line-soft pt-1">
          <dt>{t.costTotal}</dt>
          <dd className="text-right font-semibold text-ink">{formatValue(row.total)}</dd>
          <dd />
        </div>
      </dl>
    </div>
  );
}

function CachedInputShareChart({
  entries,
  activeId,
  onActivate,
  onClear,
}: {
  entries: LeaderboardEntry[];
  activeId: string | null;
  onActivate: (id: string) => void;
  onClear: () => void;
}) {
  const { t } = useLocale();
  const narrow = useIsNarrow();
  const rows: BarRow[] = entries
    .map((entry) => ({
      id: entry.id,
      model: entry.model,
      effort: entry.effort,
      color: vendorColor(entry.vendor),
      logo: vendorLogo(entry.vendor),
      values: [entry.cachedInputTokenShare],
      total: entry.cachedInputTokenShare,
    }))
    .sort(
      (a, b) =>
        b.total - a.total ||
        a.model.localeCompare(b.model) ||
        (a.effort ?? "").localeCompare(b.effort ?? ""),
    );
  const shareTicks = [0, 0.2, 0.4, 0.6, 0.8, 1];
  const shared = {
    rows,
    segmentColors: (row: BarRow) => row.color,
    axisMax: 1,
    formatAxis: formatCachedInputShareTick,
    axisLabel: t.axisCachedInputShare,
    ariaLabel: t.cachedInputShareTitle,
    renderTooltip: (row: BarRow) => <CachedInputShareTooltip row={row} />,
    activeId,
    onActivate,
    onClear,
  };

  return narrow ? (
    <StackedRows {...shared} xTicks={shareTicks} />
  ) : (
    <StackedBars {...shared} yTicks={shareTicks} yAxisWidth={62} fillOpacity={0.9} />
  );
}

function CachedInputShareTooltip({ row }: { row: BarRow }) {
  const { t } = useLocale();

  return (
    <div className="border border-line bg-raised px-3 py-2.5 shadow-xl">
      <ModelTooltipTitle datum={row} />
      <div className="mt-2 flex items-baseline justify-between gap-5 font-data text-[10px]">
        <span className="text-muted">{t.tipCachedInputShare}</span>
        <span className="text-[12px] font-semibold text-ink">
          {formatCachedInputShare(row.values[0])}
        </span>
      </div>
    </div>
  );
}

function ModelTooltipTitle({
  datum,
}: {
  datum: { model: string; effort: string | null };
}) {
  return (
    <div className="font-data text-[12px] font-semibold">
      {datum.model}
      {datum.effort && <span className="ml-1.5 text-[10px] text-faint">[{datum.effort}]</span>}
    </div>
  );
}

function ChartSkeleton() {
  return <div className="h-[620px] animate-pulse bg-raised/40" />;
}

function mobileChartHeight(rows: number): number {
  // Extra room for x-axis ticks + bottom axis title on narrow layouts.
  return Math.max(440, rows * 52 + 96);
}

function niceAxisMaximum(value: number): number {
  if (value <= 0) return 1;
  const roughStep = value / 5;
  const magnitude = 10 ** Math.floor(Math.log10(roughStep));
  const normalizedStep = roughStep / magnitude;
  const niceStep =
    normalizedStep <= 1
      ? 1
      : normalizedStep <= 2
        ? 2
        : normalizedStep <= 2.5
          ? 2.5
          : normalizedStep <= 5
            ? 5
            : 10;
  const step = niceStep * magnitude;
  return Math.ceil(value / step) * step;
}

function totalBreakdown(breakdown: Breakdown): number {
  return (
    breakdown.input +
    breakdown.cachedInput +
    breakdown.output +
    breakdown.reasoning +
    breakdown.cacheWrite
  );
}

function formatAxisCost(value: number): string {
  if (value >= 10) return `$${Math.round(value)}`;
  if (value >= 1) return `$${value.toFixed(1).replace(/\.0$/, "")}`;
  return `$${value.toFixed(2)}`;
}

function formatAxisTokens(value: number): string {
  return formatCount(value);
}

function formatCost(value: number): string {
  if (value >= 1) return `$${value.toFixed(2)}`;
  if (value >= 0.01) return `$${value.toFixed(3)}`;
  return `$${value.toFixed(4)}`;
}

function formatTokenValue(value: number): string {
  return Math.round(value).toLocaleString();
}

function formatShare(value: number, total: number): string {
  return total > 0 ? `${Math.round((value / total) * 100)}%` : "0%";
}

function formatCachedInputShareTick(value: number): string {
  return `${Math.round(value * 100)}%`;
}

function formatCachedInputShare(value: number): string {
  return `${(value * 100).toFixed(1)}%`;
}
