import { type CSSProperties, useMemo, useState } from "react";
import theme from "antd/es/theme";
import ArrowDownOutlined from "@ant-design/icons/es/icons/ArrowDownOutlined";
import ArrowUpOutlined from "@ant-design/icons/es/icons/ArrowUpOutlined";
import SwapOutlined from "@ant-design/icons/es/icons/SwapOutlined";
import { foundations } from "../design-system/foundations";
import { LATEST_EDITION } from "../lib/editions";
import type { LeaderboardEntry } from "../lib/types";
import {
  formatMinutes,
  formatPassRate,
  formatTokens,
  VENDOR_NAMES,
  vendorColor,
  vendorLogo,
} from "../lib/format";
import { useLocale, type Messages } from "../lib/i18n";
import { Link } from "../lib/router";
import { modelPath } from "../lib/modelRoutes";
import { defaultVisibleIds } from "../lib/models";
import LinkArrow from "./LinkArrow";
import SectionHeading from "./SectionHeading";
import ModelFilter from "./ModelFilter";
import VendorFilterBar from "./VendorFilterBar";
import "./leaderboard.css";

type SortKey = "passAt1" | "avgCostUsd" | "avgOutputTokens" | "avgSteps" | "avgMinutes";

const COLUMNS: Array<{ key: SortKey; labelKey: keyof Messages }> = [
  { key: "passAt1", labelKey: "colPassAt1" },
  { key: "avgCostUsd", labelKey: "colCost" },
  { key: "avgOutputTokens", labelKey: "colOutTok" },
  { key: "avgSteps", labelKey: "colSteps" },
  { key: "avgMinutes", labelKey: "colTime" },
];

/** Pass@1 bars are drawn against a fixed 0–100% scale. */
const PASS_SCALE = 1;

export default function LeaderboardTable({
  edition = LATEST_EDITION.id,
  pinned = false,
  entries,
  visibleIds,
  onVisibleIdsChange,
  hiddenVendors,
  onHiddenVendorsChange,
  activeId,
  onActivate,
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
}) {
  const { t } = useLocale();
  const { token } = theme.useToken();
  const boardStyle = useMemo(() => {
    const { color, typography } = foundations(token);
    return {
      ...Object.fromEntries(Object.entries(color).map(([key, value]) => [`--cfe-${key}`, value])),
      "--board-title": `${typography.section.size}px`,
      "--board-control": `${typography.control.size}px`,
      "--board-note": `${typography.note.size}px`,
    } as CSSProperties;
  }, [token]);
  const [sortKey, setSortKey] = useState<SortKey>("passAt1");
  const [descending, setDescending] = useState(true);

  const modelFiltered = useMemo(() => {
    if (!entries) return [];
    const allowed = visibleIds ?? defaultVisibleIds(entries);
    return entries.filter((e) => allowed.has(e.id));
  }, [entries, visibleIds]);

  const vendors = useMemo(
    () =>
      [...new Set(modelFiltered.map((e) => e.vendor))].sort((a, b) =>
        (VENDOR_NAMES[a] ?? a).localeCompare(VENDOR_NAMES[b] ?? b),
      ),
    [modelFiltered],
  );

  const sorted = useMemo(() => {
    return modelFiltered
      .filter((e) => !hiddenVendors.has(e.vendor))
      .sort((a, b) => {
        const av = a[sortKey];
        const bv = b[sortKey];
        if (av == null && bv == null) return 0;
        if (av == null) return 1;
        if (bv == null) return -1;
        return descending ? bv - av : av - bv;
      });
  }, [modelFiltered, hiddenVendors, sortKey, descending]);

  function toggleVendor(vendor: string) {
    const next = new Set(hiddenVendors);
    if (next.has(vendor)) next.delete(vendor);
    else next.add(vendor);
    onHiddenVendorsChange(next);
  }

  function toggleSort(key: SortKey) {
    if (key === sortKey) {
      setDescending((d) => !d);
    } else {
      setSortKey(key);
      setDescending(key === "passAt1");
    }
  }

  return (
    <section className="cfe-board font-data" style={boardStyle}>
      <div className="board-heading">
        <SectionHeading id="leaderboard" title={t.leaderboard} />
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
      <VendorFilterBar
        vendors={vendors}
        hiddenVendors={hiddenVendors}
        onToggle={toggleVendor}
        onShowAll={() => onHiddenVendorsChange(new Set())}
        onClearAll={() => onHiddenVendorsChange(new Set(vendors))}
        className="board-vendors"
      />

      {/* Mobile: stacked list, no column headers. */}
      <div className="board-surface sm:hidden">
        {!entries ? (
          Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="border-b border-line-soft px-1 py-3 last:border-0">
              <div className="h-3.5 animate-pulse bg-raised/50" />
            </div>
          ))
        ) : sorted.length === 0 ? (
          <p className="py-8 text-center text-[12px] text-muted">{t.noModelsSelected}</p>
        ) : (
          sorted.map((e, i) => (
            <ListItem
              key={e.id}
              entry={e}
              rank={i + 1}
              active={activeId === e.id}
              dimmed={activeId != null && activeId !== e.id}
              onActivate={() => onActivate(e.id)}
              edition={edition}
              pinned={pinned}
            />
          ))
        )}
      </div>

      {/* Desktop: full table. */}
      <div className="board-surface hidden overflow-x-auto sm:block">
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th scope="col">
                <span className="board-rank" aria-hidden="true">#</span>
                {t.colModel}
              </th>
              {COLUMNS.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  aria-sort={sortKey === col.key ? (descending ? "descending" : "ascending") : undefined}
                >
                  <button type="button" onClick={() => toggleSort(col.key)}>
                    {t[col.labelKey]}
                    {sortKey !== col.key ? (
                      <SwapOutlined rotate={90} aria-hidden="true" />
                    ) : descending ? (
                      <ArrowDownOutlined aria-hidden="true" />
                    ) : (
                      <ArrowUpOutlined aria-hidden="true" />
                    )}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {!entries ? (
              Array.from({ length: 6 }).map((_, i) => <SkeletonRow key={i} />)
            ) : sorted.length === 0 ? (
              <tr>
                <td colSpan={6} className="board-empty text-muted">
                  {t.noModelsSelected}
                </td>
              </tr>
            ) : (
              sorted.map((e, i) => (
                <TableRow
                  key={e.id}
                  entry={e}
                  rank={i + 1}
                  active={activeId === e.id}
                  dimmed={activeId != null && activeId !== e.id}
                  onActivate={() => onActivate(e.id)}
                  edition={edition}
                  pinned={pinned}
                />
              ))
            )}
          </tbody>
          <tfoot>
            <tr>
              <td />
              <td>
                <div className="flex items-center gap-2.5">
                  <div className="flex min-w-0 flex-1 justify-between">
                    <span>0%</span>
                    <span>25%</span>
                    <span>50%</span>
                    <span>75%</span>
                    <span>100%</span>
                  </div>
                  <span className="board-score invisible" aria-hidden="true">
                    00%
                  </span>
                </div>
              </td>
              <td colSpan={4} />
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  );
}

interface RowProps {
  entry: LeaderboardEntry;
  rank: number;
  active: boolean;
  dimmed: boolean;
  onActivate: () => void;
  edition: string;
  pinned: boolean;
}

function ModelIdentity({
  entry, rank, edition, pinned,
}: Pick<RowProps, "entry" | "rank" | "edition" | "pinned">) {
  const logo = vendorLogo(entry.vendor);
  return (
    <div className="board-identity">
      <span className={`board-rank ${rank <= 3 ? "board-top" : ""}`}>{rank}</span>
      {logo ? (
        <img src={logo} alt={entry.vendor} width={18} height={18} />
      ) : (
        <span className="board-dot" style={{ background: vendorColor(entry.vendor) }} />
      )}
      <div className="min-w-0">
        <Link
          href={modelPath(entry.id, edition, pinned)}
          onClick={(e) => e.stopPropagation()}
        >
          {entry.model}<LinkArrow horizontal />
        </Link>
        <div className="board-meta">
          {VENDOR_NAMES[entry.vendor] ?? entry.vendor}
          {entry.effort && <span> [{entry.effort}]</span>}
        </div>
      </div>
    </div>
  );
}

function ListItem({ entry, rank, active, dimmed, onActivate, edition, pinned }: RowProps) {
  const { t } = useLocale();
  const color = vendorColor(entry.vendor);

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onActivate}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onActivate();
        }
      }}
      aria-pressed={active}
      className={`board-entry ${dimmed ? "opacity-35" : ""}`}
    >
      <div className="flex items-start justify-between gap-2">
        <ModelIdentity entry={entry} rank={rank} edition={edition} pinned={pinned} />
        <span className="board-score">
          {formatPassRate(entry.passAt1)}
        </span>
      </div>

      <div className="my-2">
        <PassBar
          value={entry.passAt1}
          rollouts={entry.passAt1ByRollout}
          color={color}
        />
      </div>

      <div className="board-metrics">
        <span>
          <span>{t.colCost} </span>
          {entry.avgCostUsd == null ? "—" : `$${entry.avgCostUsd.toFixed(2)}`}
        </span>
        <span>
          <span>{t.colOutTok} </span>
          {formatTokens(entry.avgOutputTokens)}
        </span>
        <span>
          <span>{t.colSteps} </span>
          {entry.avgSteps}
        </span>
        <span>
          <span>{t.colTime} </span>
          {formatMinutes(entry.avgMinutes)}
        </span>
      </div>
    </div>
  );
}

function SkeletonRow() {
  return (
    <tr className="border-b border-line-soft last:border-0">
      <td colSpan={6} className="board-skeleton">
        <div className="h-3.5 animate-pulse bg-raised/50" />
      </td>
    </tr>
  );
}

function TableRow({ entry, rank, active, dimmed, onActivate, edition, pinned }: RowProps) {
  const color = vendorColor(entry.vendor);

  return (
    <tr
      onClick={onActivate}
      data-active={active}
      className={`board-entry ${dimmed ? "opacity-35" : ""}`}
    >
      <td>
        <ModelIdentity entry={entry} rank={rank} edition={edition} pinned={pinned} />
      </td>
      <td>
        <div className="flex items-center gap-2.5">
          <PassBar
            value={entry.passAt1}
            rollouts={entry.passAt1ByRollout}
            color={color}
          />
          <span className="board-score">
            {formatPassRate(entry.passAt1)}
          </span>
        </div>
      </td>
      <td>
        {entry.avgCostUsd == null ? "—" : `$${entry.avgCostUsd.toFixed(2)}`}
      </td>
      <td>{formatTokens(entry.avgOutputTokens)}</td>
      <td>{entry.avgSteps}</td>
      <td>{formatMinutes(entry.avgMinutes)}</td>
    </tr>
  );
}

/** Horizontal pass@1 bar with per-rollout points linked by a line. */
function PassBar({
  value,
  rollouts,
  color,
}: {
  value: number;
  rollouts: number[];
  color: string;
}) {
  const mean = Math.min(value / PASS_SCALE, 1) * 100;
  const xs = rollouts.map((r) => Math.max(0, Math.min(r / PASS_SCALE, 1) * 100));
  const lo = xs.length ? Math.min(...xs) : 0;
  const hi = xs.length ? Math.max(...xs) : 0;

  return (
    <div className="relative h-4 min-w-0 flex-1" aria-hidden="true">
      <div className="absolute inset-y-1 inset-x-0 bg-[var(--cfe-soft)]" />
      <div
        className="absolute inset-y-1 left-0"
        style={{ width: `${mean}%`, background: color }}
      />
      {xs.length > 0 && (
        <svg className="absolute inset-0 h-full w-full overflow-visible">
          {xs.length >= 2 && (
            <line
              x1={`${lo}%`}
              y1="50%"
              x2={`${hi}%`}
              y2="50%"
              stroke="var(--cfe-ink)"
              strokeWidth={1}
            />
          )}
          {xs.map((x, i) => (
            <circle
              key={`pt-${i}`}
              cx={`${x}%`}
              cy="50%"
              r={2}
              fill="var(--cfe-ink)"
            />
          ))}
        </svg>
      )}
    </div>
  );
}
