import { withBase } from "./basePath.ts";

export function formatPercent(fraction: number): string {
  return `${Math.round(fraction * 100)}%`;
}

/** Pass@1, the leaderboard score, to one decimal place: 0.88 → "88.0%". */
export function formatPassRate(fraction: number): string {
  return `${(fraction * 100).toFixed(1)}%`;
}

export function formatCount(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (value >= 10_000) return `${Math.round(value / 1000)}k`;
  if (value >= 1000) return `${(value / 1000).toFixed(1).replace(/\.0$/, "")}k`;
  return `${Math.round(value)}`;
}

/**
 * Exact count with thousands separators, for figures a reader may want to read
 * or cite precisely. `formatCount` abbreviates and belongs on chart axes.
 */
export function formatExactCount(value: number): string {
  return new Intl.NumberFormat("en").format(Math.round(value));
}

export function formatTokens(value: number): string {
  return value >= 1000 ? `${Math.round(value / 1000)}k` : `${value}`;
}

export function formatMinutes(value: number): string {
  const total = Math.round(value);
  if (total >= 60) {
    const hours = Math.floor(total / 60);
    const minutes = total % 60;
    return `${hours}h ${minutes.toString().padStart(2, "0")}m`;
  }
  return `${total}m`;
}

export const VENDOR_COLORS: Record<string, string> = {
  nvidia: "#74B71B",
  anthropic: "#e08a6d",
  openai: "#8ecbff",
  google: "#7ea6f5",
  xai: "#c3ccd9",
  moonshot: "#b99cf5",
  zhipu: "#f0b45c",
  deepseek: "#6d8df0",
  bytedance: "#5fd4d0",
  xiaomi: "#f2a3c0",
  minimax: "#e8788a",
  qwen: "#7868f2",
  ricursive: "#3a3a3a",
};

/** Company names for chart legends. */
export const VENDOR_NAMES: Record<string, string> = {
  nvidia: "NVIDIA",
  anthropic: "Anthropic",
  openai: "OpenAI",
  google: "Google",
  xai: "xAI",
  moonshot: "Moonshot",
  zhipu: "Zhipu AI",
  deepseek: "DeepSeek",
  bytedance: "ByteDance",
  xiaomi: "Xiaomi",
  minimax: "MiniMax",
  qwen: "Qwen",
  ricursive: "Ricursive",
};

export function vendorColor(vendor: string): string {
  return VENDOR_COLORS[vendor] ?? "#8f9cb0";
}

/** Logos vendored in site/public/logos/, tinted with the vendor's chart color. */
export function vendorLogo(vendor: string): string | null {
  return vendor in VENDOR_COLORS ? withBase(`/logos/${vendor}.svg`) : null;
}

const MODEL_VENDORS: Array<[prefix: string, vendor: string]> = [
  ["nemotron", "nvidia"],
  ["claude", "anthropic"],
  ["gpt", "openai"],
  ["gemini", "google"],
  ["grok", "xai"],
  ["glm", "zhipu"],
  ["deepseek", "deepseek"],
  ["doubao", "bytedance"],
  ["kimi", "moonshot"],
  ["qwen", "qwen"],
  ["mimo", "xiaomi"],
  ["minimax", "minimax"],
  ["ripple", "ricursive"],
];

/** Infer the logo vendor from the stable model slug used in task/trial URLs. */
export function modelVendor(id: string): string {
  return MODEL_VENDORS.find(([prefix]) => id.startsWith(prefix))?.[1] ?? "other";
}

/** Companies whose evaluated models in Analog Design Bench release open weights. */
export const OPEN_WEIGHT_VENDORS = new Set<string>([
  "deepseek",
  "minimax",
  "moonshot",
  "nvidia",
  "qwen",
  "ricursive",
  "xiaomi",
  "zhipu",
]);

export function isOpenWeightModel(entry: { vendor: string }): boolean {
  return OPEN_WEIGHT_VENDORS.has(entry.vendor);
}

export function modelLabel(e: { model: string; effort: string | null }): string {
  return e.effort ? `${e.model} [${e.effort}]` : e.model;
}
