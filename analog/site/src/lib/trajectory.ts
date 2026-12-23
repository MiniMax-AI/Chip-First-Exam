export type EventKind =
  | "system"
  | "developer"
  | "user"
  | "thinking"
  | "text"
  | "tool_call"
  | "tool_result"
  | "tool_error"
  | "raw";

export interface TrajEvent {
  kind: EventKind;
  title?: string;
  body: string;
}

export interface TrajStep {
  id: string;
  label: string;
  subtitle?: string;
  meta?: string;
  events: TrajEvent[];
}

const LEGACY_TASK_PREFIX =
  "\u4ea4\u4ed8\u7eaa\u5f8b\uff08\u65f6\u95f4\u76d2\uff09\uff1a\u5148\u7528\u6700\u77ed\u8def\u5f84\u628a\u4e00\u4e2a\u80fd\u8dd1\u901a\u6d4b\u8bd5\u7684\u7248\u672c\u5199\u5165 /app/circuit.spi\uff0c\u4e4b\u540e\u6bcf\u53d6\u5f97\u5b9e\u8d28\u6539\u8fdb\u5c31\u8986\u76d6\u66f4\u65b0\uff1b\u4e0d\u8981\u628a\u5168\u90e8\u9884\u7b97\u7528\u5728\u63a2\u7d22\u6216\u53cd\u590d\u91cd\u8dd1\u4e0a\u3002\u82e5\u5269\u4f59\u65f6\u95f4\u4e0d\u8db3\u7ea6 20 \u5206\u949f\uff0c\u7acb\u5373\u505c\u6b62\u63a2\u7d22\uff0c\u628a\u5f53\u524d\u6700\u4f18\u7248\u672c\u5199\u5165 /app/circuit.spi \u5e76\u7ed3\u675f\u672c\u8f6e\u3002\u5373\u4f7f\u672a\u5b8c\u5168\u6536\u655b\uff0c\u4e5f\u5fc5\u987b\u7559\u4e0b\u5f53\u524d\u6700\u4f18\u7684\u53ef\u8bc4\u6d4b\u7535\u8def\u3002";

function displayInitialEvent(event: TrajEvent): TrajEvent {
  if (event.kind !== "user") return event;
  for (const separator of ["\n\n", "\r\n\r\n"]) {
    const prefix = LEGACY_TASK_PREFIX + separator;
    if (event.body.startsWith(prefix)) {
      return { ...event, body: event.body.slice(prefix.length) };
    }
  }
  return event;
}

export function parseTrajectorySteps(
  text: string,
  options: { displayOnly?: boolean } = {},
): TrajStep[] {
  const steps: TrajStep[] = [];
  let requestIndex = 0;
  let previousResponseTime = 0;

  for (const line of text.split("\n")) {
    if (!line.trim()) continue;
    let row: unknown;
    try {
      row = JSON.parse(line);
    } catch {
      row = undefined;
    }
    if (!isRecord(row)) {
      steps.push({
        id: `raw-${steps.length}`,
        label: "Raw",
        events: [{ kind: "raw", body: line }],
      });
      continue;
    }

    if (row.type === "initial_prompt") {
      const events: TrajEvent[] = [];
      const system = contentText(row.system);
      if (system) events.push({ kind: "system", body: system });
      for (const msg of asRecords(row.messages)) events.push(...messageEvents(msg));
      steps.push({
        id: "prompt",
        label: "Initial prompt",
        events: options.displayOnly ? events.map(displayInitialEvent) : events,
      });
      continue;
    }

    const req = Number(row.request_time) || 0;
    const res = Number(row.response_time) || 0;
    const toolEvents = asRecords(row.tool_results).map((tr): TrajEvent => ({
        kind: tr.is_error ? "tool_error" : "tool_result",
        title: String(tr.tool_use_id ?? "").slice(0, 24),
        body: contentText(tr.content),
    }));
    if (toolEvents.length) {
      const elapsed = previousResponseTime && req
        ? fmtDuration(Math.max(0, req - previousResponseTime))
        : undefined;
      steps.push({
        id: `tool-${requestIndex}-${steps.length}`,
        label: requestIndex ? `Tool execution ${requestIndex}` : "Tool execution",
        meta: elapsed ? `${elapsed} execution` : undefined,
        events: toolEvents,
      });
    }

    requestIndex += 1;
    const events: TrajEvent[] = [];
    for (const msg of asRecords(row.messages)) events.push(...messageEvents(msg));
    const usage = isRecord(row.usage) ? row.usage : {};
    const out = Number(usage.output_tokens) || 0;
    const inn =
      (Number(usage.input_tokens) || 0) +
      (Number(usage.cache_read_input_tokens) || 0) +
      (Number(usage.cache_creation_input_tokens) || 0);
    const stop = row.stop_reason ? String(row.stop_reason) : undefined;
    const dur = req && res ? fmtDuration(res - req) : undefined;

    steps.push({
      id: `request-${requestIndex}`,
      label: `Model request ${requestIndex}`,
      subtitle: stop,
      meta: [dur ? `${dur} response` : null, inn ? `${fmtInt(inn)} in` : null, out ? `${fmtInt(out)} out` : null]
        .filter(Boolean)
        .join(" · "),
      events,
    });
    if (res) previousResponseTime = res;
  }

  return steps;
}

function messageEvents(msg: Record<string, unknown>): TrajEvent[] {
  const type = String(msg.type ?? msg.role ?? "text");
  if (type === "thinking") {
    const readable = contentText(msg.text);
    if (readable) return [{ kind: "thinking", body: readable }];
    const encrypted = contentText(msg.encrypted_content);
    if (encrypted) return [{ kind: "thinking", body: `Encrypted thinking (raw): ${encrypted}` }];
    const signature = contentText(msg.signature);
    if (signature) return [{ kind: "thinking", body: `Thinking text unavailable; provider signature: ${signature}` }];
    return [{ kind: "thinking", body: "Thinking text unavailable in the original response." }];
  }
  if (type === "text" || type === "assistant") {
    const body = contentText(msg.text ?? msg.content);
    return body ? [{ kind: "text", body }] : [];
  }
  if (type === "user") {
    return [{ kind: "user", body: contentText(msg.content) }];
  }
  if (type === "system" || type === "developer") {
    return [{ kind: type, body: contentText(msg.content ?? msg.text) }];
  }
  if (type === "message") {
    const role = String(msg.role ?? "raw");
    const body = contentText(msg.content);
    if (!body) return [];
    if (role === "system" || role === "developer") return [{ kind: role, body }];
    if (role === "user") return [{ kind: "user", body }];
    if (role === "assistant") return [{ kind: "text", body }];
  }
  if (type === "tool_call" || type === "tool_use") {
    return [
      {
        kind: "tool_call",
        title: String(msg.name ?? "tool"),
        body: prettyJson(msg.input ?? msg.arguments ?? {}),
      },
    ];
  }
  if (Array.isArray(msg.content)) {
    return asRecords(msg.content).flatMap((part) => messageEvents(part));
  }
  return [{ kind: "raw", body: prettyJson(msg) }];
}

function contentText(value: unknown): string {
  if (value == null) return "";
  if (typeof value === "string") return value;
  if (Array.isArray(value)) {
    return value
      .map((part) => {
        if (typeof part === "string") return part;
        if (!isRecord(part)) return prettyJson(part);
        if (typeof part.text === "string") return part.text;
        if ("content" in part) return contentText(part.content);
        return prettyJson(part);
      })
      .filter(Boolean)
      .join("\n\n");
  }
  if (isRecord(value)) {
    if (typeof value.text === "string") return value.text;
    if ("content" in value) return contentText(value.content);
  }
  return prettyJson(value);
}

function asRecords(value: unknown): Array<Record<string, unknown>> {
  return Array.isArray(value) ? value.filter(isRecord) : [];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function prettyJson(value: unknown): string {
  return JSON.stringify(value ?? "", null, 2);
}

function fmtInt(n: number) {
  return Math.round(n).toLocaleString("en-US");
}

function fmtDuration(ms: number) {
  if (!ms) return "—";
  const sec = ms / 1000;
  if (sec < 60) return `${sec.toFixed(1)}s`;
  const min = sec / 60;
  if (min < 60) return `${min.toFixed(1)}m`;
  return `${(min / 60).toFixed(1)}h`;
}
