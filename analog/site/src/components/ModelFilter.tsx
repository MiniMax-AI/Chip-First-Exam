import { useEffect, useRef, useState } from "react";
import type { LeaderboardEntry } from "../lib/types";
import { isOpenWeightModel, modelLabel, vendorLogo } from "../lib/format";
import { useLocale } from "../lib/i18n";
import { defaultVisibleIds } from "../lib/models";

/**
 * Multi-select dropdown for choosing which models are visible.
 * `selected === null` means the site default (every available model).
 */
export default function ModelFilter({
  entries,
  selected,
  onChange,
}: {
  entries: LeaderboardEntry[];
  selected: Set<string> | null;
  onChange: (next: Set<string> | null) => void;
}) {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent | TouchEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const defaults = defaultVisibleIds(entries);
  const effective = selected ?? defaults;
  const openIds = new Set(entries.filter(isOpenWeightModel).map((e) => e.id));
  const closedIds = new Set(entries.filter((e) => !isOpenWeightModel(e)).map((e) => e.id));

  function sameIds(a: Set<string>, b: Set<string>) {
    return a.size === b.size && [...a].every((id) => b.has(id));
  }

  function applySelection(next: Set<string>) {
    onChange(sameIds(next, defaults) ? null : next);
  }

  function toggle(id: string) {
    const next = new Set(effective);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    applySelection(next);
  }

  function selectWeightGroup(group: "open" | "closed") {
    const target = group === "open" ? openIds : closedIds;
    applySelection(sameIds(effective, target) ? defaults : new Set(target));
  }

  const allSelected = sameIds(effective, defaults);
  const noneSelected = effective.size === 0;
  const onlyOpenSelected = openIds.size > 0 && sameIds(effective, openIds);
  const onlyClosedSelected = closedIds.size > 0 && sameIds(effective, closedIds);

  return (
    // Keep the anchor on the right so `right-0` popups never hang off-screen
    // after the toolbar wraps on narrow viewports.
    <div ref={ref} className="relative ml-auto shrink-0">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-haspopup="listbox"
        className={`inline-flex min-h-9 items-center gap-1.5 px-0.5 font-data text-[9px] transition-colors hover:text-ink sm:min-h-0 sm:px-0 sm:text-[11px] ${
          effective.size < entries.length || open ? "text-accent" : "text-muted"
        }`}
      >
        {onlyOpenSelected && (
          <span
            data-model-active-badge="open"
            className="inline-flex items-center gap-1 rounded-sm border border-accent bg-accent-soft px-1.5 py-0.5 font-semibold text-accent-ink"
          >
            <svg width="9" height="9" viewBox="0 0 12 12" aria-hidden="true" className="shrink-0">
              <circle cx="6" cy="6" r="4.8" fill="var(--color-accent)" />
              <circle cx="6" cy="6" r="1.9" fill="var(--color-bg)" />
            </svg>
            <span>{t.openWeightShort}</span>
          </span>
        )}
        {onlyClosedSelected && (
          <span
            data-model-active-badge="closed"
            className="inline-flex items-center gap-1 rounded-sm border border-[#64748b] bg-[#e2e8f0] px-1.5 py-0.5 font-semibold text-[#1e293b]"
          >
            <svg width="9" height="9" viewBox="0 0 12 12" aria-hidden="true" className="shrink-0">
              <circle cx="6" cy="6" r="4.5" fill="#475569" />
            </svg>
            <span>{t.closedShort}</span>
          </span>
        )}
        <span>
          {t.models} {effective.size}/{entries.length} {open ? "▴" : "▾"}
        </span>
      </button>
      {open && (
        <div
          role="listbox"
          aria-label={t.models}
          className="absolute right-0 z-20 mt-1.5 w-[min(19rem,calc(100vw-2rem))] border border-line bg-raised p-1 shadow-xl"
        >
          <div className="flex justify-between px-2 font-data text-[10px]">
            <button
              type="button"
              className={`min-h-8 transition-colors hover:text-ink ${
                allSelected ? "font-medium text-accent-ink" : "text-muted"
              }`}
              onClick={() => onChange(null)}
            >
              {t.selectAll}
            </button>
            <button
              type="button"
              className={`min-h-8 transition-colors hover:text-ink ${
                noneSelected ? "font-medium text-accent-ink" : "text-muted"
              }`}
              onClick={() => onChange(new Set())}
            >
              {t.clear}
            </button>
          </div>
          {openIds.size > 0 && closedIds.size > 0 && (
            <div className="mb-1 grid grid-cols-2 gap-1 border-b border-line px-1.5 pb-1.5 pt-0.5 font-data text-[10px]">
              <button
                type="button"
                data-model-group="open"
                aria-pressed={onlyOpenSelected}
                onClick={() => selectWeightGroup("open")}
                className={`inline-flex min-h-8 cursor-pointer items-center justify-center gap-1.5 border px-2 py-1 transition-colors ${
                  onlyOpenSelected
                    ? "border-accent bg-accent-soft font-medium text-accent-ink"
                    : "border-line bg-surface text-muted hover:border-accent/60 hover:text-ink"
                }`}
              >
                <svg width="10" height="10" viewBox="0 0 12 12" aria-hidden="true" className="shrink-0">
                  <circle cx="6" cy="6" r="4.8" fill="var(--color-accent)" />
                  <circle cx="6" cy="6" r="1.9" fill="var(--color-bg)" />
                </svg>
                <span className="truncate">
                  {t.openWeightModelsCount.replace("{count}", String(openIds.size))}
                </span>
              </button>
              <button
                type="button"
                data-model-group="closed"
                aria-pressed={onlyClosedSelected}
                onClick={() => selectWeightGroup("closed")}
                className={`inline-flex min-h-8 cursor-pointer items-center justify-center gap-1.5 border px-2 py-1 transition-colors ${
                  onlyClosedSelected
                    ? "border-accent bg-accent-soft font-medium text-accent-ink"
                    : "border-line bg-surface text-muted hover:border-accent/60 hover:text-ink"
                }`}
              >
                <svg width="10" height="10" viewBox="0 0 12 12" aria-hidden="true" className="shrink-0">
                  <circle cx="6" cy="6" r="4.5" fill="var(--color-muted)" />
                </svg>
                <span className="truncate">
                  {t.closedModelsCount.replace("{count}", String(closedIds.size))}
                </span>
              </button>
            </div>
          )}
          <ul className="max-h-[min(20rem,50svh)] overflow-y-auto overscroll-contain sm:max-h-72">
            {entries.map((e) => {
              const logo = vendorLogo(e.vendor);
              return (
                <li key={e.id}>
                  <label className="flex min-h-11 cursor-pointer items-center gap-2 px-2.5 py-2 font-data text-[12px] hover:bg-surface sm:min-h-10 sm:px-2 sm:py-1.5 sm:text-[11px]">
                    <input
                      type="checkbox"
                      checked={effective.has(e.id)}
                      onChange={() => toggle(e.id)}
                      style={{ accentColor: "var(--color-accent)" }}
                    />
                    {logo && <img src={logo} alt="" className="size-3.5 shrink-0" />}
                    <span className="truncate">{modelLabel(e)}</span>
                  </label>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
