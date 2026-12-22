import { useEffect, useRef, useState } from "react";
import type { LeaderboardEntry } from "../lib/types";
import { isOpenWeightModel, modelLabel, vendorLogo } from "../lib/format";
import { type Messages, useLocale } from "../lib/i18n";
import { defaultVisibleIds } from "../lib/models";

/**
 * Multi-select dropdown for choosing which models are visible.
 * `selected === null` means the site default (every available model).
 */
export default function ModelFilter({
  entries,
  labels,
  selected,
  onChange,
}: {
  entries: LeaderboardEntry[];
  labels?: Messages;
  selected: Set<string> | null;
  onChange: (next: Set<string> | null) => void;
}) {
  const { t: siteLabels } = useLocale();
  const t = labels ?? siteLabels;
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
    <div ref={ref} className="cfe-model-picker">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-haspopup="listbox"
        className="model-trigger"
        data-filtered={!allSelected}
      >
        {onlyOpenSelected && (
          <span data-model-active-badge="open" title={t.openWeightShort}>
            <svg width="9" height="9" viewBox="0 0 12 12" aria-hidden="true">
              <circle cx="6" cy="6" r="4.8" fill="var(--cfe-accent, #047857)" />
              <circle cx="6" cy="6" r="1.9" fill="#fff" />
            </svg>
            <span>{t.openWeightShort}</span>
          </span>
        )}
        {onlyClosedSelected && (
          <span data-model-active-badge="closed" title={t.closedShort}>
            <svg width="9" height="9" viewBox="0 0 12 12" aria-hidden="true">
              <circle cx="6" cy="6" r="4.5" fill="#475569" />
            </svg>
            <span>{t.closedShort}</span>
          </span>
        )}
        <span>
          {t.models} {effective.size}/{entries.length}
        </span>
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <path d="m4 6 4 4 4-4" />
        </svg>
      </button>
      {open && (
        <div
          role="listbox"
          aria-label={t.models}
          className="model-panel"
        >
          <div className="model-actions">
            <button
              type="button"
              data-selected={allSelected}
              onClick={() => onChange(null)}
            >
              {t.selectAll}
            </button>
            <button
              type="button"
              data-selected={noneSelected}
              onClick={() => onChange(new Set())}
            >
              {t.clear}
            </button>
          </div>
          {openIds.size > 0 && closedIds.size > 0 && (
            <div className="model-groups">
              <button
                type="button"
                data-model-group="open"
                aria-pressed={onlyOpenSelected}
                onClick={() => selectWeightGroup("open")}
              >
                <svg width="10" height="10" viewBox="0 0 12 12" aria-hidden="true">
                  <circle cx="6" cy="6" r="4.8" fill="var(--cfe-accent, #047857)" />
                  <circle cx="6" cy="6" r="1.9" fill="#fff" />
                </svg>
                <span>
                  {t.openWeightModelsCount.replace("{count}", String(openIds.size))}
                </span>
              </button>
              <button
                type="button"
                data-model-group="closed"
                aria-pressed={onlyClosedSelected}
                onClick={() => selectWeightGroup("closed")}
              >
                <svg width="10" height="10" viewBox="0 0 12 12" aria-hidden="true">
                  <circle cx="6" cy="6" r="4.5" fill="var(--cfe-muted, #55637a)" />
                </svg>
                <span>
                  {t.closedModelsCount.replace("{count}", String(closedIds.size))}
                </span>
              </button>
            </div>
          )}
          <ul>
            {entries.map((e) => {
              const logo = vendorLogo(e.vendor);
              return (
                <li key={e.id}>
                  <label>
                    <input
                      type="checkbox"
                      checked={effective.has(e.id)}
                      onChange={() => toggle(e.id)}
                    />
                    {logo && <img src={logo} alt="" width="14" height="14" />}
                    <span>{modelLabel(e)}</span>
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
