/**
 * Per-token USD prices keyed by model_web (billable model name), primarily
 * snapshotted from LiteLLM's model_prices_and_context_window.json (2026-08-01),
 * with documented provider-source additions below.
 * https://github.com/BerriAI/litellm/blob/main/model_prices_and_context_window.json
 *
 * Looked up via model_web in aggregate.ts (falls back to model_slug). Token
 * rates do not vary by thinking effort. Token fields missing from the CSV are
 * treated as 0.
 */
export interface ModelPrice {
  input: number;
  cachedInput: number;
  output: number;
}

export const MODEL_PRICES: Record<string, ModelPrice> = {
  // Official Google standard API rates per 1M tokens, checked 2026-11-30:
  // $3 input, $0.15 cached input, $15 output.
  // https://ai.google.dev/gemini-api/docs/pricing#gemini-4-neon
  "gemini-4-neon": { input: 3e-06, cachedInput: 1.5e-07, output: 1.5e-05 },
  // Official OpenAI standard API rates per 1M tokens, checked 2026-11-30:
  // $8 input, $0.4 cached input, $40 output, $10 cache writes.
  // https://developers.openai.com/api/docs/models/gpt-6.2-astra
  "gpt-6.2-astra": { input: 8e-06, cachedInput: 4e-07, output: 4e-05 },
  // Official OpenAI standard API rates per 1M tokens, checked 2026-11-30:
  // $2 input, $0.1 cached input, $10 output, $2.5 cache writes.
  // https://developers.openai.com/api/docs/models/gpt-6.2-sol
  "gpt-6.2-sol": { input: 2e-06, cachedInput: 1e-07, output: 1e-05 },
  // Official OpenAI standard API rates (per 1M tokens): $10 input, $1 cached
  // input, $12.50 cache writes, and $50 output. The calculator derives the
  // cache-write rate from its 1.25x input-price multiplier.
  // https://developers.openai.com/api/docs/models/gpt-6-astra
  "gpt-6-astra": { input: 1e-5, cachedInput: 1e-6, output: 5e-5 },
  // Public result slug for the max-reasoning benchmark run.
  "gpt-6-astra-thinking-max": { input: 1e-5, cachedInput: 1e-6, output: 5e-5 },
  "claude-fable-5": { input: 1e-5, cachedInput: 1e-6, output: 5e-5 },
  "claude-opus-4-8": { input: 5e-6, cachedInput: 5e-7, output: 2.5e-5 },
  "claude-opus-5": { input: 5e-6, cachedInput: 5e-7, output: 2.5e-5 },
  // Slug fallbacks for effort-suffixed Claude Opus 5 runs.
  "claude-opus-5-high": { input: 5e-6, cachedInput: 5e-7, output: 2.5e-5 },
  "claude-opus-5-max": { input: 5e-6, cachedInput: 5e-7, output: 2.5e-5 },
  "claude-opus-5-xhigh": { input: 5e-6, cachedInput: 5e-7, output: 2.5e-5 },
  // Official Anthropic standard rates: $4/M input, $0.20/M cache reads,
  // $20/M output. https://platform.claude.com/docs/en/models/opus-5-5/overview
  "claude-opus-5-5": { input: 4e-6, cachedInput: 2e-7, output: 2e-5 },
  "claude-opus-5-5-max": { input: 4e-6, cachedInput: 2e-7, output: 2e-5 },
  // Official Anthropic standard rates (per 1M tokens): $1 input, $0.10 cache
  // hits, and $5 output. https://www.anthropic.com/claude/haiku
  "claude-haiku-4-5": { input: 1e-6, cachedInput: 1e-7, output: 5e-6 },
  "gpt-5-4": { input: 2.5e-6, cachedInput: 2.5e-7, output: 1.5e-5 },
  "gpt-5-5": { input: 5e-6, cachedInput: 5e-7, output: 3e-5 },
  // Official OpenAI standard short-context rates (per 1M tokens). Luna and
  // Terra reflect the 2026-07-30 price reduction:
  // https://openai.com/index/advancing-the-price-performance-frontier-with-gpt-5-6/
  "gpt-5-6-sol": { input: 5e-6, cachedInput: 5e-7, output: 3e-5 },
  "gpt-5-6-terra": { input: 2e-6, cachedInput: 2e-7, output: 1.2e-5 },
  "gpt-5-6-luna": { input: 2e-7, cachedInput: 2e-8, output: 1.2e-6 },
  "deepseek-v4-flash": { input: 1.4e-7, cachedInput: 2.8e-9, output: 2.8e-7 },
  // CSV model_web for the preview run; same rates as deepseek-v4-flash.
  "deepseek-v4-flash-preview": { input: 1.4e-7, cachedInput: 2.8e-9, output: 2.8e-7 },
  // Official model version of deepseek-v4-flash; LiteLLM has no versioned key yet.
  // https://api-docs.deepseek.com/quick_start/pricing/
  "deepseek-v4-flash-0731": { input: 1.4e-7, cachedInput: 2.8e-9, output: 2.8e-7 },
  "deepseek-v4-pro": { input: 4.35e-7, cachedInput: 3.625e-9, output: 8.7e-7 },
  // Official DeepSeek V4.1-Flash off-peak rates per 1M tokens (checked
  // 2026-09-24): $0.15 input, $0.003 cached input, and $0.60 output.
  // The API also exposes this model as deepseek-flash; the dated result slug
  // is kept as an alias so future imports cannot silently lose its cost.
  // https://api-docs.deepseek.com/quick_start/pricing/
  "deepseek-v4-1-flash": { input: 1.5e-7, cachedInput: 3e-9, output: 6e-7 },
  "deepseek-v4-1-flash-260910": { input: 1.5e-7, cachedInput: 3e-9, output: 6e-7 },
  // Dated cohorts share the existing frozen pricing estimate for comparison;
  // this is not a claim about their actual billed cost or a new price check.
  "deepseek-v4-1-flash-0910": { input: 1.5e-7, cachedInput: 3e-9, output: 6e-7 },
  "deepseek-v4-1-flash-1017": { input: 1.5e-7, cachedInput: 3e-9, output: 6e-7 },
  "deepseek-v4-1-flash-1214": { input: 1.5e-7, cachedInput: 3e-9, output: 6e-7 },
  "deepseek-flash": { input: 1.5e-7, cachedInput: 3e-9, output: 6e-7 },
  "gemini-3-5-flash": { input: 1.5e-6, cachedInput: 1.5e-7, output: 9e-6 },
  // Google introductory list rates through 2026-11-30, checked 2026-10-19:
  // $2/M input, $0.10/M cache, $10/M output including thought tokens.
  // https://ai.google.dev/gemini-api/docs/pricing
  "gemini-4-argon-20261019": { input: 2e-6, cachedInput: 1e-7, output: 1e-5 },
  // Baseten public list-price comparison estimate, not actual endpoint billing.
  // Checked 2026-10-19: https://www.baseten.co/library/nemotron-35-super-vl/
  "nemotron-3-5-super-vl-20261018": { input: 2e-7, cachedInput: 4e-8, output: 5e-7 },
  // Official Z.AI prices per 1M tokens (current list price, checked 2026-09-24):
  // GLM-5.3 is $1.40 input, $0.26 cached input, and $4.40 output.
  // https://docs.z.ai/guides/overview/pricing
  "GLM-5.3": { input: 1.4e-6, cachedInput: 2.6e-7, output: 4.4e-6 },
  "glm-5-3": { input: 1.4e-6, cachedInput: 2.6e-7, output: 4.4e-6 },
  // GLM-5.3-Flash is $0.15 input, $0.03 cached input, and $0.50 output.
  "GLM-5.3 Flash": { input: 1.5e-7, cachedInput: 3e-8, output: 5e-7 },
  "glm-5-3-flash": { input: 1.5e-7, cachedInput: 3e-8, output: 5e-7 },
  "glm-5-2": { input: 1.4e-6, cachedInput: 2.6e-7, output: 4.4e-6 },
  "mimo-v2-5-pro": { input: 1e-6, cachedInput: 2e-7, output: 3e-6 },
  // Xiaomi's 2026-09-22 real-time API market list price, per 1M tokens:
  // $0.435 uncached input, $0.0036 cache hit, $0.87 output. Cache writes are
  // free, so aggregate.ts excludes them from Xiaomi's estimated token cost.
  // https://mimo.mi.com/docs/en-US/pricing
  "Mimo-v2.6-pro": { input: 4.35e-7, cachedInput: 3.6e-9, output: 8.7e-7 },
  "mimo-v2-6-pro": { input: 4.35e-7, cachedInput: 3.6e-9, output: 8.7e-7 },
  "minimax-m3": { input: 3e-7, cachedInput: 6e-8, output: 1.2e-6 },
  // Official MiniMax standard API rates per 1M tokens, checked 2026-12-01:
  // $0.15 input, $0.015 cached input, $0.60 output.
  // https://platform.minimax.io/docs/guides/pricing-paygo
  "minimax-m3.1-flash": { input: 1.5e-7, cachedInput: 1.5e-8, output: 6e-7 },
  // Official MiniMax standard API rates per 1M tokens, checked 2026-12-03:
  // $0.80 input, $0.05 cached input, $3.10 output.
  // https://platform.minimax.io/docs/pricing/overview
  "minimax-m4": { input: 8e-7, cachedInput: 5e-8, output: 3.1e-6 },
  // Official international Kimi API rates (per 1M tokens): $3 input,
  // $0.30 cache hits, and $15 output. https://platform.kimi.ai/
  "kimi-k3": { input: 3e-6, cachedInput: 3e-7, output: 1.5e-5 },
  // CSV model_web for the 1M-context Kimi K3 runs; Kimi publishes the same
  // K3 rates under the versionless API model name.
  "kimi-k3-1m": { input: 3e-6, cachedInput: 3e-7, output: 1.5e-5 },
  // Official international list rates per 1M tokens, checked 2026-10-26:
  // $2 input/cache write, $0.20 cache hit, $10 output.
  // https://platform.kimi.ai/ (comparison estimate, not actual endpoint billing)
  "kimi-k3.1-pro": { input: 2e-6, cachedInput: 2e-7, output: 1e-5 },
  // OpenRouter list rates of the GMICloud endpoint per 1M tokens, checked 2026-11-08:
  // $0.20 input, $0.05 cache read, $0.60 output; no cache-write price is listed.
  // https://openrouter.ai/ricursiveai/ripple-65b-preview (comparison estimate, not billing)
  "ripple-65b-preview": { input: 2e-7, cachedInput: 5e-8, output: 6e-7 },
  // OpenRouter listing rates of qwen/qwen3.8-27b per 1M tokens, checked 2026-11-09:
  // $0.15 input, $0.0375 cache read, $1.875 output; no cache-write price is listed.
  // https://openrouter.ai/qwen/qwen3.8-27b (comparison estimate, not billing)
  "qwen-3-8-27b": { input: 1.5e-7, cachedInput: 3.75e-8, output: 1.875e-6 },
  // OpenRouter rates (per 1M tokens): $2 input, $0.25 cache reads, $2.50
  // cache writes, and $6 output. The shared cost calculator derives that
  // cache-write rate from its 1.25x input-price multiplier.
  // https://openrouter.ai/api/v1/model/qwen/qwen3.8-max
  "qwen-3-8-max": { input: 2e-6, cachedInput: 2.5e-7, output: 6e-6 },
  // Volcengine lists ¥6 input, ¥1.20 cache hits, and ¥30 output per 1M tokens.
  // Converted to USD using the ECB 2026-07-27 reference rates
  // (€1 = ¥7.7059 and €1 = $1.1389, so $1 = ¥6.7661).
  // https://www.volcengine.com/product/doubao
  "doubao-seed-evolving": { input: 8.87e-7, cachedInput: 1.77e-7, output: 4.43e-6 },
  // Not in LiteLLM (only the Seed 2.0 series, tiered); mid-tier Seed 2.0 Pro
  // prices from https://www.volcengine.com/docs/82379/1330310 as a proxy.
  "doubao-seed-2-1-pro": { input: 7e-7, cachedInput: 7e-7, output: 3.5e-6 },
};
