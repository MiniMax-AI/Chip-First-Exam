/**
 * Public release date of each V2 model, keyed by `model_web` (the evaluated model,
 * snapshot suffix included). The release-date chart plots only the models listed
 * here, so add a date when a new V2 model is published.
 *
 * Unless noted, dates follow Razavi Bench's
 * docs/data/direct_qa/model_release_dates.json.
 */
export const V2_RELEASE_DATES: Record<string, string> = {
  // https://www.minimax.io/news (MiniMax-M4 release, December 3, 2026)
  "minimax-m4": "2026-12-03",
  // https://www.minimax.io/news (MiniMax-M3.1-Flash release, October 19, 2026)
  "minimax-m3.1-flash": "2026-10-19",
  // https://www.minimax.io/news (MiniMax-M3 release, June 1, 2026)
  "minimax-m3": "2026-06-01",
  // https://ai.google.dev/gemini-api/docs/changelog (November 18, 2026, GA)
  "gemini-4-neon": "2026-11-18",
  // https://developers.openai.com/api/docs/changelog (Nov 17, 2026)
  "gpt-6.2-astra": "2026-11-17",
  // https://developers.openai.com/api/docs/changelog (Nov 17, 2026)
  "gpt-6.2-sol": "2026-11-17",
  // Public availability dates, separate from the dated evaluation cohorts.
  // Month-level release date supplied by the benchmark maintainer.
  "kimi-k3.1-pro": "2026-10",
  // https://www.ricursive.com/ripple (OpenRouter listing created 2026-11-04 UTC)
  "ripple-65b-preview": "2026-11-04",
  // Open weights released 2026-08-14 (https://artificialanalysis.ai/models/qwen3-8-27b;
  // OpenRouter listed qwen/qwen3.8-27b the same day).
  "qwen-3-8-27b": "2026-08-14",
  // https://cloud.google.com/blog/products/ai-machine-learning/gemini-4-argon-available-on-google-cloud
  "gemini-4-argon": "2026-10-13",
  "gemini-4-argon-20261019": "2026-10-13",
  // https://build.nvidia.com/nvidia/nemotron-3.5-super-vl-120b-a12b/modelcard
  "nemotron-3-5-super-vl": "2026-10-15",
  "nemotron-3-5-super-vl-20261015": "2026-10-15",
  "nemotron-3-5-super-vl-20261018": "2026-10-15",
  "gpt-5-5": "2026-04-23",
  // https://mimo.mi.com/docs/en-US/updates/model
  "mimo-v2-5-pro": "2026-04-23",
  "claude-fable-5": "2026-06-09",
  // https://docs.z.ai/release-notes/new-released (Coding Plan first, API on 06-16)
  "glm-5-2": "2026-06-13",
  "gpt-5-6-sol": "2026-07-09",
  "gpt-5-6-terra": "2026-07-09",
  "gpt-5-6-luna": "2026-07-09",
  "kimi-k3": "2026-07-16",
  "claude-opus-5": "2026-07-24",
  // https://api-docs.deepseek.com/updates/
  "deepseek-v4-flash-0731": "2026-07-31",
  "qwen-3-8": "2026-08-03",
  // https://api-docs.deepseek.com/news/news260813/
  "deepseek-v4-pro-0813": "2026-08-13",
  // https://docs.z.ai/release-notes/new-released (Coding Plan first, API on 08-18)
  "glm-5-3": "2026-08-14",
  // The endpoint's 2026-08-27 update; it first launched on 2026-06-23.
  // https://ark.volcengine.com/region:cn-beijing/model/detail?name=doubao-seed-evolving
  "doubao-seed-evolving-0828": "2026-08-27",
  "glm-5-3-flash": "2026-08-28",
  "gpt-6-astra": "2026-09-03",
  "deepseek-v4-1-flash": "2026-09-10",
  "deepseek-v4-1-flash-0910": "2026-09-10",
  // Dated endpoint configuration evaluated on 2026-10-18.
  "deepseek-v4-1-flash-1017": "2026-10-17",
  // DeepSeek-V4.1-Flash-1214 release, December 14, 2026.
  "deepseek-v4-1-flash-1214": "2026-12-14",
  // The V2 rows ran the 260915 version (model_api_id doubao-seed-2-1-pro-260915),
  // released 2026-09-15; Doubao Seed 2.1 Pro first launched on 2026-06-23.
  // https://ark.volcengine.com/region:cn-beijing/model/detail?name=doubao-seed-2-1-pro
  "doubao-seed-2-1-pro": "2026-09-15",
  "claude-opus-5-5": "2026-09-22",
  "mimo-v2-6-pro": "2026-09-22",
};

/** Month-only dates use the column midpoint without inventing a release day. */
export function releaseMonths(date: string): number {
  const [year, month, day] = date.split("-").map(Number);
  const start = year * 12 + month - 1;
  if (day === undefined) return start + 0.5;
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return start + (day - 0.5) / days;
}

/** UTC evaluation dates, keyed by configuration slug, not model snapshot. */
export const V2_EVALUATION_DATES: Record<string, string> = {
  "deepseek-v4-1-flash-1214-max": "2026-12-15",
  "minimax-m4-20261130-max": "2026-11-30",
  "minimax-m3-1-flash-20261028-max": "2026-10-28",
  "gemini-4-neon-20261130-xhigh": "2026-11-30",
  "gpt-6-2-astra-20261130-max": "2026-11-30",
  "gpt-6-2-sol-20261130-max": "2026-11-30",
  "deepseek-v4-1-flash-1017": "2026-10-18",
  "deepseek-v4-1-flash-1017-max": "2026-10-20",
  "kimi-k3-1-pro-20261026-max": "2026-10-26",
  "ripple-65b-preview-20261107-max": "2026-11-07",
  "qwen-3-8-27b-20261108-max": "2026-11-08",
};
