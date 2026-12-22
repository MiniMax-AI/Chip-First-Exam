import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type CSSProperties,
} from "react";
import { LATEST_EDITION, tasksIndexDataUrl } from "../lib/editions";
import { editionTimeline, releaseTitle } from "../lib/releaseLabels";
import { useLocale, type Messages } from "../lib/i18n";
import { Link } from "../lib/router";
import { taskCategoryLabel, V2_CATEGORY_ORDER } from "../lib/taskCategories";
import { useJson } from "../lib/useData";
import type { TaskIndex, TaskIndexEntry } from "../lib/types";
import { FilterChips } from "../design-system/FilterChips";
import { TaskCardAuthors } from "./TaskAuthors";

export type V2VerificationMode = "pvt" | "pvt-mc" | "nominal";
type V2BadgeKind = "category" | "verification" | "process" | "simulator";

export function displayV2Title(title: string): string {
  const stripped = title.replace(/^Design\s+(?:an?\s+)?/i, "").trim();
  if (!stripped) return title;
  return stripped.charAt(0).toUpperCase() + stripped.slice(1);
}

export function v2VerificationMode(
  task: Pick<TaskIndexEntry, "id" | "keywords">,
): V2VerificationMode {
  const kws = new Set(task.keywords ?? []);
  if (kws.has("monte-carlo") || /-mc(?:-|$)/.test(task.id)) return "pvt-mc";
  if (
    kws.has("pvt") ||
    kws.has("process-corners") ||
    kws.has("corners") ||
    /-(?:pvt|pt)(?:-|$)/.test(task.id)
  ) {
    return "pvt";
  }
  return "nominal";
}

const VERIFICATION_ORDER: readonly V2VerificationMode[] = ["pvt", "pvt-mc", "nominal"];

function verificationChipLabel(mode: V2VerificationMode, zh: boolean): string {
  if (mode === "pvt-mc") return zh ? "PVT + 蒙特卡洛" : "PVT + MC";
  if (mode === "pvt") return zh ? "PVT 工艺角" : "PVT Corners";
  return zh ? "标称角 (TT)" : "Nominal (TT)";
}

function verificationBadgeLabel(mode: V2VerificationMode): string {
  if (mode === "pvt-mc") return "PVT+MC";
  if (mode === "pvt") return "PVT";
  return "TT";
}

const V2_SHORT_CATEGORY_EN: Record<string, string> = {
  "amplifiers-filters": "Amplifiers & Filters",
  "data-converters": "Data Converters",
  "power-references": "Power & References",
  "sampling-switched-capacitor": "Sampling & SC",
  "rf-clock-high-speed": "RF & High-Speed",
};

const V2_SHORT_CATEGORY_ZH: Record<string, string> = {
  "amplifiers-filters": "放大器与滤波",
  "data-converters": "数据转换器",
  "power-references": "电源与基准",
  "sampling-switched-capacitor": "采样与开关电容",
  "rf-clock-high-speed": "射频与高速",
};

const V2_BADGE_STYLE: Record<string, string> = {
  sky130: "bg-bg text-muted",
  ngspice: "bg-bg text-muted",
  // Categories (curated soft tints matching V3 palette)
  "amplifiers-filters": "bg-[#cffafe] text-[#155e75]",
  "data-converters": "bg-[#d1fae5] text-[#065f46]",
  "power-references": "bg-[#fee2e2] text-[#991b1b]",
  "sampling-switched-capacitor": "bg-[#ecfccb] text-[#3f6212]",
  "rf-clock-high-speed": "bg-[#ffedd5] text-[#9a3412]",
  // Verification regime
  pvt: "bg-[#e0e7ff] text-[#3730a3]",
  "pvt-mc": "bg-[#ede9fe] text-[#5b21b6]",
  nominal: "bg-[#f1f5f9] text-[#475569]",
};

const V2_CATEGORY_COLOR: Record<string, string> = {
  "amplifiers-filters": "#248fb1",
  "data-converters": "#25a583",
  "power-references": "#e35e50",
  "sampling-switched-capacitor": "#98af3b",
  "rf-clock-high-speed": "#ef9439",
};

const V2_VERIFICATION_COLOR: Record<V2VerificationMode, string> = {
  pvt: "#505cdd",
  "pvt-mc": "#8941ba",
  nominal: "#8c97aa",
};

const PASS_RATE_BINS: Array<[number, number, string]> = [
  [0, 30, "≤30%"],
  [31, 40, "31–40%"],
  [41, 50, "41–50%"],
  [51, 60, "51–60%"],
  [61, 70, "61–70%"],
  [71, 100, ">70%"],
];

type PickFilters = Partial<Record<"category" | "verification", string>>;

const V2BadgeFilterContext = createContext<{
  pick: (kind: V2BadgeKind, value: string) => void;
  isOnly: (kind: V2BadgeKind, value: string) => boolean;
} | null>(null);

function V2Badge({
  kind,
  value,
  label,
  interactive = true,
}: {
  kind: V2BadgeKind;
  value: string;
  label: string;
  interactive?: boolean;
}) {
  const filter = useContext(V2BadgeFilterContext);
  const base = `rounded-sm px-1.5 py-0.5 font-semibold ${V2_BADGE_STYLE[value] ?? "bg-raised text-muted"}`;
  if (!filter || !interactive) return <span className={base}>{label}</span>;
  const only = filter.isOnly(kind, value);
  function activate(event: { preventDefault(): void; stopPropagation(): void }) {
    event.preventDefault();
    event.stopPropagation();
    filter!.pick(kind, value);
  }
  return (
    <span
      role="button"
      tabIndex={0}
      aria-pressed={only}
      onClick={activate}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") activate(event);
      }}
      className={`${base} cursor-pointer transition hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${
        only ? "ring-2 ring-ink/60 ring-offset-1 ring-offset-bg" : ""
      }`}
    >
      {label}
    </span>
  );
}

export default function TasksPage({
  edition = LATEST_EDITION.id,
  tasksPath = "/tasks",
  dataUrl,
}: {
  edition?: string;
  tasksPath?: string;
  dataUrl?: string;
}) {
  return (
    <V2CatalogPage
      edition={edition}
      tasksPath={tasksPath}
      dataUrl={dataUrl ?? tasksIndexDataUrl(edition)}
    />
  );
}

function V2CatalogPage({
  edition,
  tasksPath,
  dataUrl,
}: {
  edition: string;
  tasksPath: string;
  dataUrl: string;
}) {
  const { locale, t } = useLocale();
  const zh = locale === "zh";
  const index = useJson<TaskIndex>(dataUrl);
  const tasks = index.data?.tasks ?? [];

  const [selectedCategories, setSelectedCategories] = useState<Set<string>>(() => new Set());
  const [selectedVerifications, setSelectedVerifications] = useState<Set<string>>(() => new Set());
  const [selectedProcesses, setSelectedProcesses] = useState<Set<string>>(() => new Set());
  const [selectedSimulators, setSelectedSimulators] = useState<Set<string>>(() => new Set());
  const [view, setViewState] = useState<"list" | "stats">(() =>
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("view") === "stats"
      ? "stats"
      : "list",
  );

  function setView(next: "list" | "stats") {
    setViewState(next);
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    if (next === "stats") url.searchParams.set("view", "stats");
    else url.searchParams.delete("view");
    window.history.replaceState(window.history.state, "", url);
  }

  function showOnly(filters: PickFilters) {
    setSelectedCategories(new Set(filters.category ? [filters.category] : []));
    setSelectedVerifications(new Set(filters.verification ? [filters.verification] : []));
    setView("list");
  }

  const categoryCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const task of tasks) map.set(task.category, (map.get(task.category) ?? 0) + 1);
    return map;
  }, [tasks]);

  const verificationCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const task of tasks) {
      const mode = v2VerificationMode(task);
      map.set(mode, (map.get(mode) ?? 0) + 1);
    }
    return map;
  }, [tasks]);

  const processCounts = useMemo(() => new Map([["sky130", tasks.length]]), [tasks.length]);
  const simCounts = useMemo(() => new Map([["ngspice", tasks.length]]), [tasks.length]);

  const badgeFilter = useMemo(() => {
    const only = (set: Set<string>, value: string) => set.size === 1 && set.has(value);
    const getSet = (kind: V2BadgeKind) =>
      kind === "category"
        ? selectedCategories
        : kind === "verification"
          ? selectedVerifications
          : kind === "process"
            ? selectedProcesses
            : selectedSimulators;
    const getSetter = (kind: V2BadgeKind) =>
      kind === "category"
        ? setSelectedCategories
        : kind === "verification"
          ? setSelectedVerifications
          : kind === "process"
            ? setSelectedProcesses
            : setSelectedSimulators;
    return {
      isOnly: (kind: V2BadgeKind, value: string) => only(getSet(kind), value),
      pick: (kind: V2BadgeKind, value: string) =>
        getSetter(kind)((prev) => (only(prev, value) ? new Set() : new Set([value]))),
    };
  }, [selectedCategories, selectedVerifications, selectedProcesses, selectedSimulators]);

  const visibleTasks = useMemo(
    () =>
      tasks.filter((task) => {
        const mode = v2VerificationMode(task);
        return (
          (selectedCategories.size === 0 || selectedCategories.has(task.category)) &&
          (selectedVerifications.size === 0 || selectedVerifications.has(mode)) &&
          (selectedProcesses.size === 0 || selectedProcesses.has("sky130")) &&
          (selectedSimulators.size === 0 || selectedSimulators.has("ngspice"))
        );
      }),
    [tasks, selectedCategories, selectedVerifications, selectedProcesses, selectedSimulators],
  );

  return (
    <div className="site-wrap pt-6 pb-20 sm:pt-8 sm:pb-24">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <h1 className="hero-title">{releaseTitle(edition)}</h1>
        <p className="font-data text-[13px] text-muted">
          {editionTimeline(edition)[zh ? "zh" : "en"]}
        </p>
        <div role="tablist" className="cfe-segments ml-auto">
          {(["list", "stats"] as const).map((v) => (
            <button
              key={v}
              type="button"
              role="tab"
              aria-selected={view === v}
              onClick={() => setView(v)}
            >
              {v === "list" ? (zh ? "列表" : "List") : zh ? "统计" : "Stats"}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-start gap-x-6 gap-y-2 border-t border-line pt-4">
        <ChipGroup
          label={zh ? "分类" : "Category"}
          values={V2_CATEGORY_ORDER.filter((c) => categoryCounts.has(c) || tasks.length === 0)}
          counts={categoryCounts}
          selected={selectedCategories}
          onChange={setSelectedCategories}
          format={(v) => taskCategoryLabel(v, t)}
        />
        <ChipGroup
          label={zh ? "验证条件" : "Verification"}
          values={VERIFICATION_ORDER.filter((m) => verificationCounts.has(m) || tasks.length === 0)}
          counts={verificationCounts}
          selected={selectedVerifications}
          onChange={setSelectedVerifications}
          format={(v) => verificationChipLabel(v as V2VerificationMode, zh)}
        />
        <ChipGroup
          label="PDK"
          values={["sky130"]}
          counts={processCounts}
          selected={selectedProcesses}
          onChange={setSelectedProcesses}
          format={() => "Sky130"}
        />
        <ChipGroup
          label={zh ? "仿真器" : "Simulator"}
          values={["ngspice"]}
          counts={simCounts}
          selected={selectedSimulators}
          onChange={setSelectedSimulators}
          format={() => "ngspice"}
        />
      </div>

      {index.error && (
        <div className="mt-8 border border-rose/30 bg-surface px-5 py-4">
          <p className="font-data text-sm text-rose">{t.loadError}</p>
          <p className="mt-2 text-sm text-muted">{index.error}</p>
        </div>
      )}

      <V2BadgeFilterContext.Provider value={badgeFilter}>
        {index.data &&
          (view === "stats" ? (
            <V2StatsView
              tasks={visibleTasks}
              detailBase={tasksPath}
              zh={zh}
              t={t}
              onPick={showOnly}
            />
          ) : visibleTasks.length === 0 ? (
            <p className="mt-10 border-y border-line py-8 text-center text-sm text-muted">
              {t.tasksNoCategoryResults}
            </p>
          ) : (
            <V2CatalogList tasks={visibleTasks} detailBase={tasksPath} zh={zh} t={t} />
          ))}
      </V2BadgeFilterContext.Provider>
    </div>
  );
}

function ChipGroup({
  label,
  values,
  counts,
  selected,
  onChange,
  format,
}: {
  label: string;
  values: readonly string[];
  counts: Map<string, number>;
  selected: Set<string>;
  onChange: (next: Set<string>) => void;
  format: (value: string) => string;
}) {
  function toggle(value: string) {
    const next = new Set(selected);
    if (next.has(value)) next.delete(value);
    else next.add(value);
    onChange(next);
  }
  return (
    <div className="flex min-w-0 flex-col items-start gap-2 sm:flex-row sm:first:basis-full">
      <span className="shrink-0 text-xs font-semibold text-muted sm:leading-8">{label}</span>
      <FilterChips
        variant="filter"
        label={label}
        options={values.map((value) => ({ value, label: format(value), count: counts.get(value) ?? 0 }))}
        selected={[...selected]}
        onChange={(_, value) => toggle(value)}
      />
    </div>
  );
}

function V2CatalogList({
  tasks,
  detailBase,
  zh,
  t,
}: {
  tasks: TaskIndexEntry[];
  detailBase: string;
  zh: boolean;
  t: Messages;
}) {
  return (
    <div className="mt-5 border-t border-line">
      <div className="catalog-row catalog-heading" aria-hidden="true">
        <span>{zh ? "任务名称" : "Task"}</span>
        <span>{zh ? "电路分类" : "Category"}</span>
        <span>{zh ? "验证条件" : "Verification"}</span>
        <span>{zh ? "PDK / 仿真器" : "PDK / Simulator"}</span>
        <span>{zh ? "通过次数" : "Trials passed"}</span>
      </div>
      <ul>
        {tasks.map((task) => {
          const verMode = v2VerificationMode(task);
          return (
            <li key={task.id} className="border-b border-line-soft">
              <Link
                href={`${detailBase}/${task.id}`}
                className="catalog-row group transition-colors hover:bg-bg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink"
              >
                <span className="mb-1 flex min-w-0 basis-full flex-col gap-1 lg:mb-0">
                  <span className="text-sm font-semibold text-[#285d94] underline decoration-current/25 underline-offset-4 group-hover:decoration-current">
                    {displayV2Title(task.title)}
                  </span>
                  <span className="line-clamp-3 leading-relaxed text-muted">{task.description}</span>
                  <span className="flex min-w-0 items-center gap-3 text-[11px] text-faint">
                    <span className="min-w-0 truncate">{task.id}</span>
                    <TaskCardAuthors authors={task.authors} />
                  </span>
                </span>
                <span>
                  {task.category && (
                    <V2Badge
                      kind="category"
                      value={task.category}
                      label={taskCategoryLabel(task.category, t)}
                    />
                  )}
                </span>
                <span>
                  <V2Badge
                    kind="verification"
                    value={verMode}
                    label={verificationBadgeLabel(verMode)}
                  />
                </span>
                <span className="flex flex-wrap gap-1 text-[11px]">
                  <V2Badge kind="process" value="sky130" label="Sky130" interactive={false} />
                  <V2Badge kind="simulator" value="ngspice" label="ngspice" interactive={false} />
                </span>
                {task.trials.total > 0 && (
                  <span
                    title={
                      zh
                        ? `${task.models} 个评测模型共通过 ${task.trials.passed} / ${task.trials.total} 次运行`
                        : `${task.trials.passed} of ${task.trials.total} trials passed across ${task.models} models`
                    }
                    className="tabular-nums text-ink"
                  >
                    {zh
                      ? `通过 ${task.trials.passed}/${task.trials.total}`
                      : `${task.trials.passed}/${task.trials.total} pass`}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function median(values: number[]): number | null {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

function CountUp({ value, suffix = "" }: { value: number; suffix?: string }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setShown(value);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / 900);
      setShown(Math.round(value * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return (
    <>
      {shown}
      {suffix}
    </>
  );
}

function V2CategoryDonut({
  tasks,
  zh,
  t,
  onPick,
}: {
  tasks: TaskIndexEntry[];
  zh: boolean;
  t: Messages;
  onPick: (f: PickFilters) => void;
}) {
  const [hover, setHover] = useState<string | null>(null);
  const n = tasks.length;
  const data = V2_CATEGORY_ORDER.map((c) => ({
    c,
    k: tasks.filter((task) => task.category === c).length,
  })).filter((d) => d.k > 0);
  const R = 86;
  const STROKE = 28;
  const C = 2 * Math.PI * R;
  const GAP = data.length > 1 ? 3 : 0;
  let acc = 0;
  const segs = data.map((d) => {
    const len = (C * d.k) / n;
    const seg = { ...d, len, start: acc };
    acc += len;
    return seg;
  });
  const active = data.find((d) => d.c === hover);

  return (
    <div className="flex flex-col items-center gap-3 sm:flex-row lg:min-h-[260px]">
      <div className="relative size-52 shrink-0 lg:size-44 xl:size-52">
        <svg viewBox="0 0 240 240" className="h-full w-full -rotate-90 overflow-visible">
          <defs>
            <mask id="v2-donut-mask">
              <circle
                cx="120"
                cy="120"
                r={R}
                fill="none"
                stroke="white"
                strokeWidth={STROKE + 16}
                strokeDasharray={C}
                className="stats-draw"
                style={{ "--c": C } as CSSProperties}
              />
            </mask>
          </defs>
          <circle cx="120" cy="120" r={R} fill="none" stroke="var(--color-line-soft)" strokeWidth={STROKE} />
          <g mask="url(#v2-donut-mask)">
            {segs.map((s) => (
              <circle
                key={s.c}
                cx="120"
                cy="120"
                r={R}
                fill="none"
                stroke={V2_CATEGORY_COLOR[s.c] ?? "#94a3b8"}
                strokeWidth={hover === s.c ? STROKE + 10 : STROKE}
                strokeDasharray={`${Math.max(0.1, s.len - GAP)} ${C}`}
                strokeDashoffset={-s.start}
                className="cursor-pointer transition-all duration-200"
                style={{ opacity: hover && hover !== s.c ? 0.3 : 1 }}
                onMouseEnter={() => setHover(s.c)}
                onMouseLeave={() => setHover(null)}
                onClick={() => onPick({ category: s.c })}
              >
                <title>{`${taskCategoryLabel(s.c, t)}: ${s.k}`}</title>
              </circle>
            ))}
          </g>
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-[40px] font-semibold leading-none tracking-tight tabular-nums text-ink">
            {active ? active.k : <CountUp value={n} />}
          </span>
          <span className="mt-1.5 max-w-[8rem] text-[12px] leading-tight text-muted">
            {active ? taskCategoryLabel(active.c, t) : zh ? "道题目" : "tasks"}
          </span>
          {active && (
            <span className="mt-1 font-data text-[11px] text-faint">
              {Math.round((active.k / n) * 100)}%
            </span>
          )}
        </div>
      </div>
      <ul className="flex w-full min-w-0 flex-1 flex-col">
        {data.map((d) => (
          <li key={d.c} className="border-b border-line-soft">
            <button
              type="button"
              onMouseEnter={() => setHover(d.c)}
              onMouseLeave={() => setHover(null)}
              onClick={() => onPick({ category: d.c })}
              className={`cfe-list-action flex w-full items-center gap-2 px-2 py-2 text-left xl:gap-3 ${
                hover === d.c ? "bg-raised" : ""
              }`}
            >
              <span
                className="size-2.5 shrink-0 rounded-full"
                style={{ background: V2_CATEGORY_COLOR[d.c] }}
              />
              <span className="flex-1 text-[13px] font-medium text-[#285d94] underline decoration-dotted underline-offset-4">{taskCategoryLabel(d.c, t)}</span>
              <span className="font-data font-semibold tabular-nums text-ink">{d.k}</span>
              <span className="w-10 text-right font-data text-[13px] tabular-nums text-muted">
                {Math.round((d.k / n) * 100)}%
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function V2VerificationFlow({
  tasks,
  zh,
  onPick,
}: {
  tasks: TaskIndexEntry[];
  zh: boolean;
  onPick: (f: PickFilters) => void;
}) {
  const [hover, setHover] = useState<string | null>(null);
  const n = tasks.length;
  const W = 572;
  const H = 260;
  const NODE = 12;
  const GAP = 12;
  const LX = 156;
  const RX = W - 122 - NODE;

  const cats = V2_CATEGORY_ORDER.map((c) => ({
    key: c,
    k: tasks.filter((task) => task.category === c).length,
  })).filter((d) => d.k > 0);
  const vers = VERIFICATION_ORDER.map((m) => ({
    key: m,
    k: tasks.filter((task) => v2VerificationMode(task) === m).length,
  })).filter((d) => d.k > 0);

  const scale = (H - GAP * (Math.max(cats.length, vers.length) - 1)) / n;
  const place = <K extends string>(nodes: Array<{ key: K; k: number }>) => {
    const total = nodes.reduce((a, d) => a + d.k * scale, 0) + GAP * (nodes.length - 1);
    let y = (H - total) / 2;
    return nodes.map((d) => {
      const node = { ...d, y, h: d.k * scale };
      y += node.h + GAP;
      return node;
    });
  };
  const left = place(cats);
  const right = place(vers);

  const links: Array<{ c: string; m: V2VerificationMode; k: number; y0: number; y1: number; h: number }> = [];
  const lcur = Object.fromEntries(left.map((d) => [d.key, d.y]));
  for (const c of left) {
    for (const m of right) {
      const k = tasks.filter(
        (task) => task.category === c.key && v2VerificationMode(task) === m.key,
      ).length;
      if (!k) continue;
      links.push({ c: c.key, m: m.key, k, y0: lcur[c.key], y1: 0, h: k * scale });
      lcur[c.key] += k * scale;
    }
  }
  const rcur = Object.fromEntries(right.map((d) => [d.key, d.y]));
  for (const m of right) {
    for (const c of left) {
      const link = links.find((l) => l.c === c.key && l.m === m.key);
      if (!link) continue;
      link.y1 = rcur[m.key];
      rcur[m.key] += link.h;
    }
  }

  const x0 = LX + NODE;
  const x1 = RX;
  const xm = (x0 + x1) / 2;
  const lit = (l: { c: string; m: string }) =>
    !hover || hover === `${l.c}|${l.m}` || hover === `c:${l.c}` || hover === `m:${l.m}`;
  const shortCat = (key: string) =>
    (zh ? V2_SHORT_CATEGORY_ZH[key] : V2_SHORT_CATEGORY_EN[key]) ?? key;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mx-auto h-auto max-h-[260px] w-full overflow-visible">
      <defs>
        {links.map((l) => (
          <linearGradient
            key={`${l.c}|${l.m}`}
            id={`v2-flow-${l.c}-${l.m}`}
            gradientUnits="userSpaceOnUse"
            x1={x0}
            x2={x1}
            y1="0"
            y2="0"
          >
            <stop offset="0%" stopColor={V2_CATEGORY_COLOR[l.c] ?? "#64748b"} />
            <stop offset="100%" stopColor={V2_VERIFICATION_COLOR[l.m]} />
          </linearGradient>
        ))}
      </defs>
      {links.map((l, i) => {
        const a = l.y0;
        const b = l.y1;
        const h = l.h;
        return (
          <g key={`${l.c}|${l.m}`} className="stats-rise" style={{ animationDelay: `${120 + i * 55}ms` }}>
            <path
              d={`M${x0},${a} C${xm},${a} ${xm},${b} ${x1},${b} L${x1},${b + h} C${xm},${b + h} ${xm},${a + h} ${x0},${a + h} Z`}
              fill={`url(#v2-flow-${l.c}-${l.m})`}
              className="cursor-pointer transition-opacity duration-200"
              style={{ opacity: lit(l) ? (hover ? 0.95 : 0.72) : 0.1 }}
              onMouseEnter={() => setHover(`${l.c}|${l.m}`)}
              onMouseLeave={() => setHover(null)}
              onClick={() => onPick({ category: l.c, verification: l.m })}
            >
              <title>{`${shortCat(l.c)} → ${verificationChipLabel(l.m, zh)}: ${l.k}`}</title>
            </path>
            {(h >= 26 || hover === `${l.c}|${l.m}`) && h >= 12 && (
              <text
                x={xm}
                y={(a + b) / 2 + h / 2 + 4}
                textAnchor="middle"
                className="pointer-events-none fill-white font-data text-[12px] font-semibold"
                style={{ opacity: lit(l) ? 1 : 0.15 }}
              >
                {l.k}
              </text>
            )}
          </g>
        );
      })}
      {left.map((d) => (
        <g
          key={d.key}
          className="cursor-pointer"
          onMouseEnter={() => setHover(`c:${d.key}`)}
          onMouseLeave={() => setHover(null)}
          onClick={() => onPick({ category: d.key })}
        >
          <rect x={LX} y={d.y} width={NODE} height={d.h} rx="3" fill={V2_CATEGORY_COLOR[d.key]} />
          <text
            x={LX - 8}
            y={d.y + d.h / 2}
            dominantBaseline="middle"
            textAnchor="end"
            className="fill-muted text-[12.5px] font-medium"
          >
            {shortCat(d.key)} <tspan className="font-data">{d.k}</tspan>
          </text>
        </g>
      ))}
      {right.map((d) => (
        <g
          key={d.key}
          className="cursor-pointer"
          onMouseEnter={() => setHover(`m:${d.key}`)}
          onMouseLeave={() => setHover(null)}
          onClick={() => onPick({ verification: d.key })}
        >
          <rect x={RX} y={d.y} width={NODE} height={d.h} rx="3" fill={V2_VERIFICATION_COLOR[d.key]} />
          <text
            x={RX + NODE + 8}
            y={d.y + d.h / 2}
            dominantBaseline="middle"
            className="fill-muted text-[12.5px] font-medium"
          >
            {verificationChipLabel(d.key, zh)} <tspan className="font-data">{d.k}</tspan>
          </text>
        </g>
      ))}
    </svg>
  );
}

function V2PassRateWaffle({
  tasks,
  detailBase,
}: {
  tasks: TaskIndexEntry[];
  detailBase: string;
}) {
  const rank = (task: TaskIndexEntry) =>
    V2_CATEGORY_ORDER.indexOf(task.category as (typeof V2_CATEGORY_ORDER)[number]);
  const passPct = (task: TaskIndexEntry) =>
    task.trials.total > 0 ? Math.round((task.trials.passed / task.trials.total) * 100) : 0;

  const bins = PASS_RATE_BINS.map(([lo, hi, label]) => ({
    label,
    tasks: tasks
      .filter((task) => {
        const pct = passPct(task);
        return pct >= lo && pct <= hi;
      })
      .sort((a, b) => rank(a) - rank(b)),
  }));

  let order = 0;
  return (
    <div>
      <div className="grid grid-cols-6 gap-2 sm:gap-4">
        {bins.map((bin) => (
          <div key={bin.label} className="flex flex-col justify-end">
            <span className="mb-2 text-center font-data text-[12px] tabular-nums text-muted">
              {bin.tasks.length}
            </span>
            <div className="mx-auto flex max-w-[5.5rem] flex-wrap-reverse justify-center gap-1 sm:gap-1.5">
              {bin.tasks.map((task) => {
                const pct = passPct(task);
                return (
                  <Link
                    key={task.id}
                    href={`${detailBase}/${task.id}`}
                    title={`${displayV2Title(task.title)} · ${task.trials.passed}/${task.trials.total} (${pct}%)`}
                    className="block rounded-full ring-2 ring-transparent transition-shadow hover:ring-ink/30"
                  >
                    <span
                      className="stats-pop block h-3 w-3 rounded-full sm:h-4 sm:w-4"
                      style={{
                        background: V2_CATEGORY_COLOR[task.category] ?? "#94a3b8",
                        animationDelay: `${order++ * 14}ms`,
                      }}
                    />
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-3 grid grid-cols-6 gap-2 border-t border-line pt-2 sm:gap-4">
        {bins.map((bin) => (
          <span key={bin.label} className="text-center font-data text-[11px] text-faint">
            {bin.label}
          </span>
        ))}
      </div>
    </div>
  );
}

function V2StatsView({
  tasks,
  detailBase,
  zh,
  t,
  onPick,
}: {
  tasks: TaskIndexEntry[];
  detailBase: string;
  zh: boolean;
  t: Messages;
  onPick: (filters: PickFilters) => void;
}) {
  const n = tasks.length;
  if (n === 0) {
    return <p className="mt-8 text-sm text-muted">{t.tasksNoCategoryResults}</p>;
  }

  const withMc = tasks.filter((task) => v2VerificationMode(task) === "pvt-mc").length;
  const withPvt = tasks.filter((task) => v2VerificationMode(task) !== "nominal").length;
  const nCat = V2_CATEGORY_ORDER.filter((c) => tasks.some((task) => task.category === c)).length;
  const maxModels = Math.max(0, ...tasks.map((task) => task.models));
  const totalPassed = tasks.reduce((sum, task) => sum + task.trials.passed, 0);
  const totalTrials = tasks.reduce((sum, task) => sum + task.trials.total, 0);
  const meanPassPct = totalTrials > 0 ? Math.round((totalPassed / totalTrials) * 100) : 0;
  const taskPassPcts = tasks
    .filter((task) => task.trials.total > 0)
    .map((task) => Math.round((task.trials.passed / task.trials.total) * 100));
  const medPassPct = median(taskPassPcts) ?? 0;

  const figures: Array<[string, number, string, string]> = [
    [
      zh ? "题目" : "Tasks",
      n,
      "",
      zh ? `${nCat} 个电路分类 · Sky130` : `${nCat} categories · Sky130`,
    ],
    [
      zh ? "评测模型" : "Models",
      maxModels,
      "",
      zh
        ? `共 ${totalTrials.toLocaleString("en")} 次评测运行`
        : `${totalTrials.toLocaleString("en")} evaluated runs`,
    ],
    [
      zh ? "PVT 覆盖" : "PVT coverage",
      Math.round((withPvt / n) * 100),
      "%",
      zh ? `${withPvt} / ${n} 道题目含多角签核` : `${withPvt} of ${n} multi-corner tasks`,
    ],
    [
      zh ? "蒙特卡洛" : "Monte Carlo",
      withMc,
      "",
      zh ? `${Math.round((withMc / n) * 100)}% 含失配签核` : `${Math.round((withMc / n) * 100)}% of tasks`,
    ],
    [
      zh ? "平均通过率" : "Mean pass rate",
      meanPassPct,
      "%",
      zh ? `单题中位数 ${medPassPct}%` : `median ${medPassPct}% per task`,
    ],
  ];

  const title = "text-base font-bold tracking-tight text-ink";
  const note = "mt-1.5 text-[13px] text-muted";

  return (
    <div className="mt-5 flex flex-col gap-6">
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 bg-[#f2f4f5] px-4 py-3 sm:grid-cols-3 lg:grid-cols-5">
        {figures.map(([label, value, suffix, sub], i) => (
          <div key={label} className="stats-rise" style={{ animationDelay: `${i * 80}ms` }}>
            <dt className="mr-1.5 inline font-semibold">{label}</dt>
            <dd className="inline font-bold tabular-nums">
              <CountUp value={value} suffix={suffix} />
            </dd>
            <dd className="mt-1 text-xs text-muted">{sub}</dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-6 lg:grid-cols-[44%_1fr] lg:gap-x-[4%]">
        <section>
          <h2 className={title}>{zh ? "电路分类" : "Circuit categories"}</h2>
          <p className={note}>
            {zh ? "悬停查看，点击筛选。" : "Hover to inspect, click to filter."}
          </p>
          <div className="mt-4">
            <V2CategoryDonut tasks={tasks} zh={zh} t={t} onPick={onPick} />
          </div>
        </section>
        <section>
          <h2 className={title}>{zh ? "分类 → 验证条件" : "Category → verification"}</h2>
          <p className={note}>
            {zh
              ? "条带宽度与题数成正比；点击条带或节点筛选。"
              : "Ribbon width is the task count; click a ribbon or node to filter."}
          </p>
          <div className="mt-4">
            <V2VerificationFlow tasks={tasks} zh={zh} onPick={onPick} />
          </div>
        </section>
      </div>

      <section className="border-t border-line pt-5">
        <h2 className={title}>{zh ? "实测通过率分布" : "Empirical pass-rate distribution"}</h2>
        <p className={note}>
          {zh
            ? "按全部评测模型的总运行通过率分组，每个点是一道题（颜色为分类），点击打开题目。"
            : "Tasks grouped by empirical trial pass rate across all evaluated models. Each dot is one task, coloured by category; click to open it."}
        </p>
        <div className="mt-4">
          <V2PassRateWaffle tasks={tasks} detailBase={detailBase} />
        </div>
      </section>
    </div>
  );
}
