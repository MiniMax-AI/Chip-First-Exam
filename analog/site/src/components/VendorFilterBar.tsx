import type { ReactNode } from "react";
import { VENDOR_NAMES, vendorColor } from "../lib/format";
import { useLocale } from "../lib/i18n";

/**
 * Clickable row of alphabetized company toggles with Show all / Clear all,
 * shared by the scatter chart and leaderboard table.
 */
export default function VendorFilterBar({
  vendors,
  hiddenVendors,
  onToggle,
  onShowAll,
  onClearAll,
  align = "center",
  extra,
  className = "",
}: {
  vendors: string[];
  hiddenVendors: Set<string>;
  onToggle: (vendor: string) => void;
  onShowAll: () => void;
  onClearAll: () => void;
  align?: "center" | "left";
  extra?: ReactNode;
  className?: string;
}) {
  const { t } = useLocale();
  if (vendors.length === 0) return null;

  const anyHidden = vendors.some((v) => hiddenVendors.has(v));
  const allHidden = vendors.every((v) => hiddenVendors.has(v));

  return (
    <div
      role="group"
      aria-label="Companies"
      className={`flex flex-wrap items-center gap-x-3.5 gap-y-1.5 py-1 font-data text-[11px] sm:gap-x-4 sm:text-[12px] ${
        align === "left" ? "justify-start" : "justify-center"
      } ${className}`}
    >
      {vendors.map((v) => {
        const off = hiddenVendors.has(v);
        return (
          <button
            key={v}
            type="button"
            aria-pressed={!off}
            onClick={() => onToggle(v)}
            className={`inline-flex cursor-pointer items-center gap-1.5 transition-colors ${
              off
                ? "text-faint line-through hover:text-muted"
                : "text-ink hover:text-accent"
            }`}
          >
            <span
              className={`size-2.5 shrink-0 rounded-full transition-opacity ${
                off ? "opacity-35" : ""
              }`}
              style={{ background: vendorColor(v) }}
            />
            {VENDOR_NAMES[v] ?? v}
          </button>
        );
      })}
      <span className="inline-flex items-center gap-3 border-l border-line pl-3">
        <button
          type="button"
          onClick={onShowAll}
          disabled={!anyHidden}
          className={`font-semibold transition-colors ${
            anyHidden
              ? "cursor-pointer text-ink hover:text-accent"
              : "cursor-default text-faint"
          }`}
        >
          {t.showAll}
        </button>
        <button
          type="button"
          onClick={onClearAll}
          disabled={allHidden}
          className={`font-semibold transition-colors ${
            allHidden
              ? "cursor-default text-faint"
              : "cursor-pointer text-ink hover:text-accent"
          }`}
        >
          {t.clearAll}
        </button>
      </span>
      {extra}
    </div>
  );
}
