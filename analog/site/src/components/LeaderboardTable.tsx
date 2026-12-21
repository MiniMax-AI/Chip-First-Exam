import { useMemo, useState } from "react";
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
import SectionHeading from "./SectionHeading";
import ModelFilter from "./ModelFilter";
import VendorFilterBar from "./VendorFilterBar";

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
    <section>
      <div className="flex items-start justify-between gap-3">
        <SectionHeading id="leaderboard" title={t.leaderboard} />
        {entries && (
          <div className="pt-1">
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
        align="left"
        className="mb-2.5"
      />

      {/* Mobile: stacked list, no column headers. */}
      <div className="border-y border-line font-data sm:hidden">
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
      <div className="hidden overflow-x-auto border-y border-line font-data sm:block">
        <table className="w-full min-w-[720px] border-collapse text-[12px] leading-none">
          <thead>
            <tr className="border-b border-line text-left text-[10px] tracking-[0.08em] text-faint uppercase">
              <th className="w-0 whitespace-nowrap py-2.5 pr-6 font-medium">{t.colModel}</th>
              {COLUMNS.map((col) => (
                <th
                  key={col.key}
                  className={
                    col.key === "passAt1"
                      ? "w-full min-w-[16rem] px-3 py-2.5 font-medium"
                      : "w-0 whitespace-nowrap px-3 py-2.5 text-right font-medium"
                  }
                >
                  <button
                    onClick={() => toggleSort(col.key)}
                    className={`inline-flex items-center gap-1 uppercase transition-colors hover:text-ink ${
                      sortKey === col.key ? "text-accent" : ""
                    }`}
                  >
                    {t[col.labelKey]}
                    {sortKey === col.key && (
                      <span className="normal-case">{descending ? "↓" : "↑"}</span>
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
                <td colSpan={6} className="py-8 text-center text-muted">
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
            <tr className="border-t border-line-soft">
              <td />
              <td className="px-3 py-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex min-w-0 flex-1 justify-between font-data text-[10px] tracking-wide text-faint">
                    <span>0%</span>
                    <span>25%</span>
                    <span>50%</span>
                    <span>75%</span>
                    <span>100%</span>
                  </div>
                  <span className="invisible min-w-[3.25rem]" aria-hidden="true">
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

function ListItem({
  entry,
  rank,
  active,
  dimmed,
  onActivate,
  edition,
  pinned,
}: {
  entry: LeaderboardEntry;
  rank: number;
  active: boolean;
  dimmed: boolean;
  onActivate: () => void;
  edition: string;
  pinned: boolean;
}) {
  const { t } = useLocale();
  const logo = vendorLogo(entry.vendor);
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
      className={`cursor-pointer border-b border-line-soft px-1 py-3 last:border-0 ${
        active ? "bg-accent-soft/35" : ""
      } ${dimmed ? "opacity-35" : "opacity-100"}`}
    >
      {/* Row 0: model + score */}
      <div className="flex items-baseline justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className={`w-4 shrink-0 text-right text-[11px] tabular-nums ${
              rank <= 3 ? "font-semibold text-accent" : "text-faint"
            }`}
          >
            {rank}
          </span>
          {logo ? (
            <img src={logo} alt={entry.vendor} className="size-3.5 shrink-0" />
          ) : (
            <span className="size-1.5 shrink-0 rounded-full" style={{ background: color }} />
          )}
          <Link
            href={modelPath(entry.id, edition, pinned)}
            onClick={(e) => e.stopPropagation()}
            className="truncate text-[13px] font-medium underline-offset-2 hover:text-accent hover:underline"
          >
            {entry.model}
          </Link>
          {entry.effort && (
            <span className="shrink-0 text-[10px] text-faint">[{entry.effort}]</span>
          )}
        </div>
        <span className="shrink-0 text-[13px] font-medium tabular-nums">
          {formatPassRate(entry.passAt1)}
        </span>
      </div>

      {/* Row 1: value bar */}
      <div className="mt-2 pl-6">
        <PassBar
          value={entry.passAt1}
          rollouts={entry.passAt1ByRollout}
          color={color}
        />
      </div>

      {/* Row 2: other metrics */}
      <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 pl-6 text-[11px] text-muted tabular-nums">
        <span>
          <span className="text-faint">{t.colCost} </span>
          {entry.avgCostUsd == null ? "—" : `$${entry.avgCostUsd.toFixed(2)}`}
        </span>
        <span>
          <span className="text-faint">{t.colOutTok} </span>
          {formatTokens(entry.avgOutputTokens)}
        </span>
        <span>
          <span className="text-faint">{t.colSteps} </span>
          {entry.avgSteps}
        </span>
        <span>
          <span className="text-faint">{t.colTime} </span>
          {formatMinutes(entry.avgMinutes)}
        </span>
      </div>
    </div>
  );
}

function SkeletonRow() {
  return (
    <tr className="border-b border-line-soft last:border-0">
      <td colSpan={6} className="py-3">
        <div className="h-3.5 animate-pulse bg-raised/50" />
      </td>
    </tr>
  );
}

function TableRow({
  entry,
  rank,
  active,
  dimmed,
  onActivate,
  edition,
  pinned,
}: {
  entry: LeaderboardEntry;
  rank: number;
  active: boolean;
  dimmed: boolean;
  onActivate: () => void;
  edition: string;
  pinned: boolean;
}) {
  const logo = vendorLogo(entry.vendor);
  const color = vendorColor(entry.vendor);

  return (
    <tr
      onClick={onActivate}
      className={`cursor-pointer border-b border-line-soft transition-opacity last:border-0 ${
        active ? "bg-accent-soft/35" : "hover:bg-raised/35"
      } ${dimmed ? "opacity-35" : "opacity-100"}`}
    >
      <td className="whitespace-nowrap py-2.5 pr-6">
        <div className="flex items-center gap-2.5">
          <span
            className={`w-4 text-right font-data text-[11px] tabular-nums ${
              rank <= 3 ? "font-semibold text-accent" : "text-faint"
            }`}
          >
            {rank}
          </span>
          {logo ? (
            <img src={logo} alt={entry.vendor} className="size-3.5 shrink-0" />
          ) : (
            <span className="size-1.5 shrink-0 rounded-full" style={{ background: color }} />
          )}
          <Link
            href={modelPath(entry.id, edition, pinned)}
            onClick={(e) => e.stopPropagation()}
            className="font-data text-[12px] font-medium underline-offset-2 hover:text-accent hover:underline"
          >
            {entry.model}
          </Link>
          {entry.effort && (
            <span className="font-data text-[10px] text-faint">[{entry.effort}]</span>
          )}
        </div>
      </td>
      <td className="px-3 py-2.5">
        <div className="flex items-center gap-2.5">
          <PassBar
            value={entry.passAt1}
            rollouts={entry.passAt1ByRollout}
            color={color}
          />
          <span className="min-w-[3.25rem] shrink-0 font-data font-medium tabular-nums">
            {formatPassRate(entry.passAt1)}
          </span>
        </div>
      </td>
      <td className="whitespace-nowrap px-3 py-2.5 text-right font-data text-muted tabular-nums">
        {entry.avgCostUsd == null ? "—" : `$${entry.avgCostUsd.toFixed(2)}`}
      </td>
      <td className="whitespace-nowrap px-3 py-2.5 text-right font-data text-muted tabular-nums">
        {formatTokens(entry.avgOutputTokens)}
      </td>
      <td className="whitespace-nowrap px-3 py-2.5 text-right font-data text-muted tabular-nums">
        {entry.avgSteps}
      </td>
      <td className="whitespace-nowrap px-3 py-2.5 text-right font-data text-muted tabular-nums">
        {formatMinutes(entry.avgMinutes)}
      </td>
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
      <div className="absolute inset-y-[3px] left-0 right-0 bg-raised" />
      <div
        className="absolute inset-y-[3px] left-0"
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
              stroke="var(--color-ink)"
              strokeWidth={1}
            />
          )}
          {xs.map((x, i) => (
            <circle
              key={`pt-${i}`}
              cx={`${x}%`}
              cy="50%"
              r={2}
              fill="var(--color-ink)"
            />
          ))}
        </svg>
      )}
    </div>
  );
}
