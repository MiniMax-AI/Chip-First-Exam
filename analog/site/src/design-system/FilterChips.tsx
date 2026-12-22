import "./filter-chips.css";

export interface FilterOption {
  value: string;
  label: string;
  color?: string;
  count?: number;
}

/** Controlled multi-selection. The parent decides how the selection applies to data. */
export function FilterChips({
  label,
  options,
  selected,
  variant = "vendor",
  onChange,
}: {
  label: string;
  options: FilterOption[];
  selected: string[];
  variant?: "vendor" | "filter";
  onChange: (next: string[], toggled: string) => void;
}) {
  return (
    <div className={`cfe-chips cfe-chips-${variant}`} role="group" aria-label={label}>
      {options.map(({ value, label, color, count }) => {
        const active = selected.includes(value);
        return (
          <button
            type="button"
            key={value}
            aria-pressed={active}
            onClick={() =>
              onChange(active ? selected.filter((x) => x !== value) : [...selected, value], value)
            }
          >
            {color && <i aria-hidden="true" style={{ backgroundColor: color }} />}
            {label}
            {count != null && <> <span>{count}</span></>}
          </button>
        );
      })}
    </div>
  );
}
