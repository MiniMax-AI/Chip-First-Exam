import { FilterChips } from "../design-system/FilterChips";
import { VENDOR_NAMES, vendorColor } from "../lib/format";
import { useLocale } from "../lib/i18n";

export default function VendorFilterBar({
  vendors,
  hiddenVendors,
  onToggle,
  onShowAll,
  onClearAll,
  className = "",
}: {
  vendors: string[];
  hiddenVendors: Set<string>;
  onToggle: (vendor: string) => void;
  onShowAll: () => void;
  onClearAll: () => void;
  className?: string;
}) {
  const { t, locale } = useLocale();
  if (vendors.length === 0) return null;

  const anyHidden = vendors.some((v) => hiddenVendors.has(v));
  const allHidden = vendors.every((v) => hiddenVendors.has(v));

  return (
    <div className={`scatter-vendors ${className}`}>
      <FilterChips
        label={locale === "zh" ? "厂商" : "Companies"}
        options={vendors.map((v) => ({
          value: v,
          label: VENDOR_NAMES[v] ?? v,
          color: vendorColor(v),
        }))}
        selected={vendors.filter((v) => !hiddenVendors.has(v))}
        onChange={(_, vendor) => onToggle(vendor)}
      />
      <div className="vendor-actions">
        <button type="button" onClick={onShowAll} disabled={!anyHidden}>
          {t.showAll}
        </button>
        <button type="button" onClick={onClearAll} disabled={allHidden}>
          {t.clearAll}
        </button>
      </div>
    </div>
  );
}
