import type { Messages } from "./i18n";

export const V2_CATEGORY_ORDER = [
  "amplifiers-filters",
  "data-converters",
  "power-references",
  "sampling-switched-capacitor",
  "rf-clock-high-speed",
] as const;

export function taskCategoryLabel(category: string, t: Messages): string {
  switch (category) {
    case "amplifiers-filters":
      return t.taskCategoryAmplifiersFilters;
    case "data-converters":
      return t.taskCategoryDataConverters;
    case "power-references":
      return t.taskCategoryPowerReferences;
    case "sampling-switched-capacitor":
      return t.taskCategorySamplingSwitchedCapacitor;
    case "rf-clock-high-speed":
      return t.taskCategoryRfClockHighSpeed;
    default:
      return category;
  }
}
