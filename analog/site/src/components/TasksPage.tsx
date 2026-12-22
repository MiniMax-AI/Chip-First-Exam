import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
} from "react";
import ConfigProvider from "antd/es/config-provider";
import theme from "antd/es/theme";
import { controlTheme, foundations } from "../design-system/foundations";
import Button from "antd/es/button";
import Input from "antd/es/input";
import Select from "antd/es/select";
import SearchOutlined from "@ant-design/icons/es/icons/SearchOutlined";
import ReloadOutlined from "@ant-design/icons/es/icons/ReloadOutlined";
import DownOutlined from "@ant-design/icons/es/icons/DownOutlined";
import { LATEST_EDITION, tasksIndexDataUrl } from "../lib/editions";
import { editionTimeline, releaseTitle } from "../lib/releaseLabels";
import { messages, useLocale, type Messages } from "../lib/i18n";
import { Link, navigate } from "../lib/router";
import {
  taskCategoryLabel,
  V2_CATEGORY_ORDER,
  verificationBadgeLabel,
  v2VerificationMode,
  type V2VerificationMode,
} from "../lib/taskCategories";
import { useJson } from "../lib/useData";
import type { TaskIndex, TaskIndexEntry } from "../lib/types";
import { FilterChips } from "../design-system/FilterChips";
import { TaskCardAuthors } from "./TaskAuthors";
import LinkArrow from "./LinkArrow";
import { catalogSnapshot, isPlainClick, type CatalogOrder, type CatalogSnapshot } from "../lib/taskNavigation";

export { v2VerificationMode };

declare const __TASK_REFERENCE_CHECKS__: Record<string, number>;

type V2BadgeKind = "category" | "verification" | "process" | "simulator";

export function displayV2Title(title: string): string {
  const stripped = title.replace(/^Design\s+(?:an?\s+)?/i, "").trim();
  if (!stripped) return title;
  return stripped.charAt(0).toUpperCase() + stripped.slice(1);
}

const VERIFICATION_ORDER: readonly V2VerificationMode[] = ["pvt", "pvt-mc", "nominal"];

function verificationChipLabel(mode: V2VerificationMode, zh: boolean): string {
  if (mode === "pvt-mc") return zh ? "PVT + 蒙特卡洛" : "PVT + MC";
  if (mode === "pvt") return zh ? "PVT 工艺角" : "PVT Corners";
  return zh ? "标称角 (TT)" : "Nominal (TT)";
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

const V2_CATEGORY_COLOR: Record<string, string> = {
  "amplifiers-filters": "#248fb1",
  "data-converters": "#25a583",
  "power-references": "#e35e50",
  "sampling-switched-capacitor": "#98af3b",
  "rf-clock-high-speed": "#ef9439",
};

// The flow starts at the original category color. Keep both chart keys in that hue.
function categoryPaint(category: string) {
  const base = V2_CATEGORY_COLOR[category] ?? "#94a3b8";
  const light = `color-mix(in srgb, ${base} 75%, white)`;
  return { base, light, swatch: `linear-gradient(135deg, ${light}, ${base})` };
}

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

type OpenTask = (event: MouseEvent<HTMLAnchorElement>, entry: TaskIndexEntry) => void;
type PickFilters = Partial<Record<"category" | "verification", string>>;

const V2BadgeFilterContext = createContext<{
  pick: (kind: V2BadgeKind, value: string) => void;
  isOnly: (kind: V2BadgeKind, value: string) => boolean;
} | null>(null);

function V2Badge({ kind, value, label }: {
  kind: V2BadgeKind;
  value: string;
  label: string;
}) {
  const filter = useContext(V2BadgeFilterContext);
  return (
    <button
      type="button"
      className={`catalog-${kind}`}
      aria-pressed={filter?.isOnly(kind, value)}
      onClick={() => filter?.pick(kind, value)}
    >
      {label}
    </button>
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
  const { token } = theme.useToken();
  const controls = useMemo(() => controlTheme(foundations(token)), [token]);
  const index = useJson<TaskIndex>(dataUrl);
  const tasks = index.data?.tasks ?? [];

  const [saved] = useState(() => catalogSnapshot(tasksPath));
  const [selectedCategories, setSelectedCategories] = useState<Set<string>>(() => new Set(saved?.categories));
  const [selectedVerifications, setSelectedVerifications] = useState<Set<string>>(() => new Set(saved?.verifications));
  const [selectedProcesses, setSelectedProcesses] = useState<Set<string>>(() => new Set(saved?.processes));
  const [selectedSimulators, setSelectedSimulators] = useState<Set<string>>(() => new Set(saved?.simulators));
  const [query, setQuery] = useState(saved?.query ?? "");
  const [order, setOrder] = useState<CatalogOrder>(saved?.order ?? "original");
  const [chartsOpen, setChartsOpen] = useState(saved?.chartsOpen ?? true);
  const toolbar = useRef<HTMLDivElement>(null);

  const catalog = useRef<HTMLDivElement>(null);
  const restored = useRef(false);
  useLayoutEffect(() => {
    if (!saved || !index.data || restored.current || !catalog.current) return;
    restored.current = true;
    const root = catalog.current;
    for (const details of root.querySelectorAll<HTMLDetailsElement>(".catalog-name details")) {
      details.open = saved.expanded.includes(details.dataset.taskId!);
    }
    const source = saved.fromChart ? ".catalog-dots" : ".catalog-name";
    const links = root.querySelectorAll<HTMLAnchorElement>(`${source} a`);
    Array.from(links).find((link) => link.pathname.endsWith(`/${saved.origin}`))
      ?.focus({ preventScroll: true });
    window.scrollTo({ top: saved.scrollY, behavior: "instant" });
  }, [index.data, saved]);

  function reset() {
    setQuery("");
    setOrder("original");
    setSelectedCategories(new Set());
    setSelectedVerifications(new Set());
    setSelectedProcesses(new Set());
    setSelectedSimulators(new Set());
  }

  function showOnly(filters: PickFilters) {
    setSelectedCategories(new Set(filters.category ? [filters.category] : []));
    setSelectedVerifications(new Set(filters.verification ? [filters.verification] : []));
    requestAnimationFrame(() => {
      toolbar.current?.focus({ preventScroll: true });
      toolbar.current?.scrollIntoView({ block: "start" });
    });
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

  const needle = query.trim();
  const visibleTasks = useMemo(
    () =>
      tasks.filter((task) => {
        const mode = v2VerificationMode(task);
        return (
          (!needle || matchesTask(task, needle)) &&
          (selectedCategories.size === 0 || selectedCategories.has(task.category)) &&
          (selectedVerifications.size === 0 || selectedVerifications.has(mode)) &&
          (selectedProcesses.size === 0 || selectedProcesses.has("sky130")) &&
          (selectedSimulators.size === 0 || selectedSimulators.has("ngspice"))
        );
      }),
    [tasks, needle, selectedCategories, selectedVerifications, selectedProcesses, selectedSimulators],
  );

  // Keep chart points and the source index in their original order.
  const orderedTasks = useMemo(() => orderTasks(visibleTasks, order), [visibleTasks, order]);

  const openTask: OpenTask = (event, entry) => {
    if (!isPlainClick(event) || !catalog.current) return;
    event.preventDefault();
    const snapshot: CatalogSnapshot = {
      tasksPath, query, order, chartsOpen,
      categories: [...selectedCategories],
      verifications: [...selectedVerifications],
      processes: [...selectedProcesses],
      simulators: [...selectedSimulators],
      expanded: Array.from(
        catalog.current.querySelectorAll<HTMLDetailsElement>("details[data-task-id][open]"),
        (details) => details.dataset.taskId!,
      ),
      scrollY: window.scrollY,
      origin: entry.id,
      fromChart: !!event.currentTarget.closest(".catalog-dots"),
    };
    history.replaceState({ ...history.state, taskCatalog: snapshot }, "");
    navigate(`${tasksPath}/${entry.id}`, {
      state: { tasksPath, taskIds: orderedTasks.map((task) => task.id) },
    });
  };

  const environment = (
    <div className="catalog-environment">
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
  );

  return (
    <div ref={catalog} className="site-wrap pt-6 pb-20 sm:pt-8 sm:pb-24">
      <div className="catalog-title">
        <h1 className="hero-title" title={releaseTitle(edition)}>
          {zh ? "电路任务库" : "Circuit Tasks"}
        </h1>
        <p className="font-data text-xs text-muted">
          {editionTimeline(edition)[zh ? "zh" : "en"].split(" · ")[0]}
        </p>
        <button
          className="catalog-toggle"
          type="button"
          aria-expanded={chartsOpen}
          aria-controls="task-charts"
          onClick={() => setChartsOpen(!chartsOpen)}
        >
          {chartsOpen ? (zh ? "收起图表" : "Hide charts") : (zh ? "展开图表" : "Show charts")}
          <DownOutlined aria-hidden />
        </button>
      </div>

      <div className="catalog-strip">
        {index.data && <CatalogSummary tasks={visibleTasks} total={tasks.length} zh={zh} />}
        {environment}
      </div>
      <div id="task-charts" hidden={!chartsOpen}>
        {chartsOpen && index.data && (
          <V2StatsView
            tasks={visibleTasks}
            detailBase={tasksPath}
            zh={zh}
            t={t}
            onPick={showOnly}
            onOpenTask={openTask}
          />
        )}
      </div>

      <div
        ref={toolbar}
        tabIndex={-1}
        className="catalog-filters"
        role="search"
        aria-label={zh ? "筛选任务" : "Filter tasks"}
      >
        <ConfigProvider theme={controls}>
          <Input
            aria-label={zh ? "搜索任务" : "Search tasks"}
            placeholder={zh ? "搜索 ADC、运放、VCO…" : "Search ADC, op-amp, VCO…"}
            prefix={<SearchOutlined />}
            allowClear
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <CatalogSelect
            label={zh ? "电路类别" : "Circuit category"}
            placeholder={zh ? "全部类别" : "All categories"}
            values={V2_CATEGORY_ORDER.filter((c) => categoryCounts.has(c) || tasks.length === 0)}
            counts={categoryCounts}
            selected={selectedCategories}
            onChange={setSelectedCategories}
            format={(v) => taskCategoryLabel(v, t)}
          />
          <CatalogSelect
            label={zh ? "验证条件" : "Verification"}
            placeholder={zh ? "全部验证条件" : "All conditions"}
            values={VERIFICATION_ORDER.filter((m) => verificationCounts.has(m) || tasks.length === 0)}
            counts={verificationCounts}
            selected={selectedVerifications}
            onChange={setSelectedVerifications}
            format={(v) => verificationChipLabel(v as V2VerificationMode, zh)}
          />
          <Select<CatalogOrder>
            aria-label={zh ? "任务排序" : "Sort tasks"}
            popupMatchSelectWidth={180}
            value={order}
            onChange={setOrder}
            options={[
              { value: "original", label: zh ? "原站顺序" : "Original order" },
              { value: "asc", label: zh ? "通过率从低到高" : "Lowest pass rate" },
              { value: "desc", label: zh ? "通过率从高到低" : "Highest pass rate" },
            ]}
          />
          <Button icon={<ReloadOutlined />} onClick={reset}>{zh ? "重置" : "Reset"}</Button>
        </ConfigProvider>
        <span className="catalog-count" aria-live="polite">
          {visibleTasks.length} / {tasks.length} {zh ? "道任务" : "tasks"}
        </span>
      </div>

      {index.error && (
        <div className="mt-8 border border-rose/30 bg-surface px-5 py-4">
          <p className="font-data text-sm text-rose">{t.loadError}</p>
          <p className="mt-2 text-sm text-muted">{index.error}</p>
        </div>
      )}

      <V2BadgeFilterContext.Provider value={badgeFilter}>
        {index.data && (orderedTasks.length === 0 ? (
          <p className="border-y border-line py-8 text-center text-sm text-muted">
            {zh ? "没有匹配的任务，请更换关键词或重置筛选。" : "No matching tasks. Try another keyword or reset the filters."}
          </p>
        ) : (
          <V2CatalogList
            edition={edition}
            tasks={orderedTasks}
            detailBase={tasksPath}
            zh={zh}
            t={t}
            onOpenTask={openTask}
          />
        ))}
      </V2BadgeFilterContext.Provider>
    </div>
  );
}

function normalizeSearch(value: string) {
  return value.toLowerCase()
    .replace(/[\s_-]+/g, " ")
    .replace(/\b(?:op ?amp|operational amplifier)\b|运放/g, "opamp")
    .trim();
}

export function matchesTask(task: TaskIndexEntry, query: string) {
  const needle = normalizeSearch(query);
  const fields = [
    task.id, task.title, task.description, task.category, ...(task.keywords ?? []), ...(task.authors ?? []),
    taskCategoryLabel(task.category, messages.en), taskCategoryLabel(task.category, messages.zh),
    verificationBadgeLabel(v2VerificationMode(task)),
  ];
  return fields.some((value) => normalizeSearch(value).includes(needle));
}

export function orderTasks(tasks: TaskIndexEntry[], order: CatalogOrder) {
  if (order === "original") return tasks;
  return [...tasks].sort(({ trials: a }, { trials: b }) => {
    if (!a.total || !b.total) return Number(!a.total) - Number(!b.total);
    const diff = a.passed / a.total - b.passed / b.total;
    return order === "asc" ? diff : -diff;
  });
}

interface CatalogFilterProps {
  label: string;
  values: readonly string[];
  counts: Map<string, number>;
  selected: Set<string>;
  onChange: (next: Set<string>) => void;
  format: (value: string) => string;
}

function CatalogSelect({
  label, placeholder, values, counts, selected, onChange, format,
}: CatalogFilterProps & { placeholder: string }) {
  return (
    <Select<string[]>
      mode="multiple"
      showSearch={false}
      allowClear
      aria-label={label}
      placeholder={placeholder}
      value={[...selected]}
      onChange={(next) => onChange(new Set(next))}
      popupMatchSelectWidth={270}
      maxTagCount={0}
      maxTagPlaceholder={(items) => items.length === 1 ? items[0].label : `${label} (${items.length})`}
      options={values.map((value) => ({ value, label: format(value) }))}
      optionRender={({ label, value }) => (
        <span className="flex justify-between gap-2 pr-1">
          {label}<span className="tabular-nums text-muted">{counts.get(String(value))}</span>
        </span>
      )}
    />
  );
}

function ChipGroup({
  label,
  values,
  counts,
  selected,
  onChange,
  format,
}: CatalogFilterProps) {
  function toggle(value: string) {
    const next = new Set(selected);
    if (next.has(value)) next.delete(value);
    else next.add(value);
    onChange(next);
  }
  return (
    <div className="catalog-filter">
      <span className="text-xs font-semibold text-muted">{label}</span>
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

function catalogMetrics(tasks: TaskIndexEntry[]) {
  const withMc = tasks.filter((task) => v2VerificationMode(task) === "pvt-mc").length;
  const withPvt = tasks.filter((task) => v2VerificationMode(task) !== "nominal").length;
  const totalPassed = tasks.reduce((sum, task) => sum + task.trials.passed, 0);
  const totalTrials = tasks.reduce((sum, task) => sum + task.trials.total, 0);
  return { withMc, withPvt, totalPassed, totalTrials };
}

function CatalogSummary({ tasks, total, zh }: { tasks: TaskIndexEntry[]; total: number; zh: boolean }) {
  const { withMc, withPvt, totalPassed, totalTrials } = catalogMetrics(tasks);
  const rate = totalTrials ? `${((totalPassed / totalTrials) * 100).toFixed(1)}%` : "—";
  return (
    <div className="catalog-summary" role="status">
      <span>{tasks.length}{tasks.length < total && ` / ${total}`} {zh ? "道电路题" : "tasks"}</span>
      <span>{withPvt} {zh ? "道多工况" : "multi-corner"}</span>
      <span>{withMc} {zh ? "道含蒙特卡洛验证" : "with Monte Carlo"}</span>
      <span>{zh ? "平均通过率" : "Mean pass rate"} {rate}</span>
    </div>
  );
}

function V2CatalogList({
  edition,
  tasks,
  detailBase,
  onOpenTask,
  zh,
  t,
}: {
  edition: string;
  tasks: TaskIndexEntry[];
  detailBase: string;
  onOpenTask: OpenTask;
  zh: boolean;
  t: Messages;
}) {
  const checksLabel = zh ? "参考检查组" : "Ref. checks";
  const categoryLabels = zh ? V2_SHORT_CATEGORY_ZH : V2_SHORT_CATEGORY_EN;
  return (
    <div className="catalog-list">
      <div className="catalog-row catalog-heading" aria-hidden="true">
        <span>{zh ? "任务名称" : "Task"}</span>
        <span>{zh ? "电路类别" : "Circuit category"}</span>
        <span>{zh ? "验证条件" : "Verification"}</span>
        <span title={zh ? "参考电路的检查组数" : "Reference circuit checks"}>{checksLabel}</span>
        <span>{zh ? "通过次数" : "Passes"}</span>
        <span>{zh ? "全模型通过率" : "Pass rate"}</span>
      </div>
      <ul>
        {tasks.map((task) => {
          const verMode = v2VerificationMode(task);
          const checks = __TASK_REFERENCE_CHECKS__[`${edition}/${task.id}`] ?? "—";
          const { passed, total } = task.trials;
          const pct = total > 0 ? (passed / total) * 100 : null;
          const trialsLabel = zh
            ? `${task.models} 个评测模型共通过 ${passed} / ${total} 次运行`
            : `${passed} of ${total} trials passed across ${task.models} models`;
          return (
            <li key={task.id} className="catalog-row catalog-item">
              <div className="catalog-name">
                <Link
                  href={`${detailBase}/${task.id}`}
                  title={trialsLabel}
                  onClick={(event) => onOpenTask(event, task)}
                >
                  {displayV2Title(task.title)}
                </Link>
                <details data-task-id={task.id}>
                  <summary>
                    <TaskCardAuthors authors={task.authors} />
                    <span>{zh ? "任务说明" : "Description"}</span>
                  </summary>
                  <p>{task.description}</p>
                  <p className="break-all text-xs">{task.id}</p>
                </details>
              </div>
              <V2Badge
                kind="category"
                value={task.category}
                label={categoryLabels[task.category] ?? taskCategoryLabel(task.category, t)}
              />
              <V2Badge kind="verification" value={verMode} label={verificationBadgeLabel(verMode)} />
              <span className="catalog-checks">
                <span className="min-[801px]:sr-only">{checksLabel} </span>{checks}
              </span>
              <div className="catalog-result">
                <span className="sr-only">{trialsLabel}</span>
                <span aria-hidden="true">{total > 0 ? `${passed} / ${total}` : "—"}</span>
                <span className="catalog-rate">
                  <span className="catalog-track" aria-hidden="true">
                    <span style={{ width: `${pct ?? 0}%` }} />
                  </span>
                  {pct !== null ? `${pct.toFixed(1)}%` : "—"}
                </span>
              </div>
              <LinkArrow horizontal />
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

function DonutCount({ total, highlighted }: { total: number; highlighted?: number }) {
  // Animate the first reveal only. Pointer and keyboard interaction end it immediately.
  const [intro, setIntro] = useState<number | null>(0);
  const entering = intro !== null && highlighted === undefined;
  useEffect(() => {
    if (!entering || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setIntro(null);
      return;
    }
    const start = performance.now();
    let raf = requestAnimationFrame(step);
    function step(now: number) {
      const progress = Math.max(0, (now - start) / 600);
      if (progress >= 1) {
        setIntro(null);
        return;
      }
      setIntro(Math.round(total * (1 - (1 - progress) ** 3)));
      raf = requestAnimationFrame(step);
    }
    return () => cancelAnimationFrame(raf);
  }, [entering, total]);
  return highlighted ?? intro ?? total;
}

const RING_RADIUS = 86;
const RING_WIDTH = 28;
const TAU = 2 * Math.PI;

function ringPoint(radius: number, angle: number) {
  return [120 + radius * Math.cos(angle), 120 + radius * Math.sin(angle)];
}

// Round the four corners separately so short slices keep their angular proportions.
function ringSlice(start: number, end: number, width: number) {
  const outer = RING_RADIUS + width / 2;
  const inner = RING_RADIUS - width / 2;
  const gap = Math.min(1.8 / RING_RADIUS, (end - start) / 8);
  const a = start + gap;
  const b = end - gap;
  const corner = Math.min(5, (b - a) * inner / 3);
  const arc = (r: number, from: number, to: number) =>
    `A ${r} ${r} 0 ${Math.abs(to - from) > Math.PI ? 1 : 0} ${to > from ? 1 : 0} ${ringPoint(r, to)}`;
  return [
    `M ${ringPoint(outer, a + corner / outer)}`,
    arc(outer, a + corner / outer, b - corner / outer),
    `Q ${ringPoint(outer, b)} ${ringPoint(outer - corner, b)}`,
    `L ${ringPoint(inner + corner, b)}`,
    `Q ${ringPoint(inner, b)} ${ringPoint(inner, b - corner / inner)}`,
    arc(inner, b - corner / inner, a + corner / inner),
    `Q ${ringPoint(inner, a)} ${ringPoint(inner + corner, a)}`,
    `L ${ringPoint(outer - corner, a)}`,
    `Q ${ringPoint(outer, a)} ${ringPoint(outer, a + corner / outer)} Z`,
  ].join(" ");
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
  const circumference = TAU * RING_RADIUS;
  let acc = 0;
  const segs = data.map((d) => {
    const start = TAU * acc / n;
    acc += d.k;
    const end = TAU * acc / n;
    const [x1, y1] = ringPoint(RING_RADIUS, start);
    const [x2, y2] = ringPoint(RING_RADIUS, data.length === 1 ? Math.PI : end);
    return { ...d, start, end, x1, y1, x2, y2, ...categoryPaint(d.c) };
  });
  const active = data.find((d) => d.c === hover);

  return (
    <div className="catalog-donut">
      <div className="catalog-ring relative shrink-0">
        <svg viewBox="0 0 240 240" className="h-full w-full -rotate-90 overflow-visible">
          <defs>
            {segs.map(({ c, x1, y1, x2, y2, light, base }) => (
              <linearGradient key={c} id={`ring-${c}`} gradientUnits="userSpaceOnUse" x1={x1} y1={y1} x2={x2} y2={y2}>
                <stop stopColor={light} />
                <stop offset="1" stopColor={base} />
              </linearGradient>
            ))}
            {/* The default mask bounds exclude part of the expanded hover stroke. */}
            <mask id="v2-donut-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="240" height="240">
              <circle
                cx="120"
                cy="120"
                r={RING_RADIUS}
                fill="none"
                stroke="white"
                strokeWidth={RING_WIDTH + 16}
                strokeDasharray={circumference}
                className="stats-draw"
                style={{ "--c": circumference } as CSSProperties}
              />
            </mask>
          </defs>
          <g mask="url(#v2-donut-mask)">
            {segs.map(({ c, k, start, end }) => {
              const width = RING_WIDTH + (hover === c ? 10 : 0);
              const paint = `url(#ring-${c})`;
              return (
                <g
                  key={c}
                  className="cursor-pointer motion-safe:transition-opacity duration-150"
                  opacity={hover && hover !== c ? 0.55 : 1}
                  onMouseEnter={() => setHover(c)}
                  onMouseLeave={() => setHover(null)}
                  onClick={() => onPick({ category: c })}
                >
                  <title>{`${taskCategoryLabel(c, t)}: ${k}`}</title>
                  {segs.length === 1 ? (
                    <circle cx="120" cy="120" r={RING_RADIUS} fill="none" stroke={paint} strokeWidth={width} />
                  ) : (
                    <path d={ringSlice(start, end, width)} fill={paint} className="motion-safe:transition-[d] duration-150" />
                  )}
                </g>
              );
            })}
          </g>
        </svg>
        <div className="catalog-ring-label">
          <strong><DonutCount total={n} highlighted={active?.k} /></strong>
          {active ? (
            <>
              <span className="catalog-ring-category">
                {(zh ? V2_SHORT_CATEGORY_ZH : V2_SHORT_CATEGORY_EN)[active.c]}
              </span>
              <span>{Math.round((active.k / n) * 100)}%</span>
            </>
          ) : <span>{zh ? "道题目" : "tasks"}</span>}
        </div>
      </div>
      <ul className="flex w-full min-w-0 flex-1 flex-col">
        {data.map((d) => (
          <li key={d.c} className="border-b border-line-soft">
            <button
              type="button"
              aria-label={`${taskCategoryLabel(d.c, t)} · ${d.k}`}
              onFocus={() => setHover(d.c)}
              onBlur={() => setHover(null)}
              onMouseEnter={() => setHover(d.c)}
              onMouseLeave={() => setHover(null)}
              onClick={() => onPick({ category: d.c })}
              className="cfe-list-action flex w-full items-center gap-2 px-2 py-2 text-left xl:gap-3"
              data-highlight={hover === d.c}
            >
              <span
                className="size-2.5 shrink-0 rounded-full"
                style={{ background: categoryPaint(d.c).swatch }}
              />
              <span className="flex-1 text-[13px] font-medium text-[#285d94] underline decoration-dotted underline-offset-4">
                {(zh ? V2_SHORT_CATEGORY_ZH : V2_SHORT_CATEGORY_EN)[d.c] ?? taskCategoryLabel(d.c, t)}
              </span>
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
  // Lay out the flow in CSS pixels so the labels stay readable on narrow screens.
  const svgRef = useRef<SVGSVGElement>(null);
  const [width, setWidth] = useState(572);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width) setWidth(Math.round(entry.contentRect.width));
    });
    observer.observe(svgRef.current!);
    return () => observer.disconnect();
  }, []);
  const compact = width < 470;
  const H = 202;
  const NODE = compact ? 8 : 12;
  const GAP = 10;
  const LX = compact ? 128 : 156;
  const RX = width - (compact ? 78 : 122) - NODE;

  const cats = V2_CATEGORY_ORDER.map((c) => ({
    key: c,
    k: tasks.filter((task) => task.category === c).length,
  })).filter((d) => d.k > 0);
  const vers = VERIFICATION_ORDER.map((m) => ({
    key: m,
    k: tasks.filter((task) => v2VerificationMode(task) === m).length,
  })).filter((d) => d.k > 0);

  const scale = n ? (H - GAP * (Math.max(cats.length, vers.length) - 1)) / n : 0;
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

  // Extend each ribbon to the node center so its ends sit under the rounded caps.
  const x0 = LX + NODE / 2;
  const x1 = RX + NODE / 2;
  const xm = (x0 + x1) / 2;
  const lit = (l: { c: string; m: string }) =>
    !hover || hover === `${l.c}|${l.m}` || hover === `c:${l.c}` || hover === `m:${l.m}`;
  const shortCat = (key: string) =>
    (zh ? V2_SHORT_CATEGORY_ZH[key] : V2_SHORT_CATEGORY_EN[key]) ?? key;

  return (
    <svg ref={svgRef} className="catalog-flow" height={H} fontSize={compact ? 10.5 : 12.5}>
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
      <g className="catalog-ribbons">
        {links.map((l, index) => {
          const a = l.y0;
          const b = l.y1;
          const h = l.h;
          return (
            <g key={`${l.c}|${l.m}`} style={{ animationDelay: `${index * 28}ms` }}>
              <path
                d={`M${x0},${a} C${xm},${a} ${xm},${b} ${x1},${b} L${x1},${b + h} C${xm},${b + h} ${xm},${a + h} ${x0},${a + h} Z`}
                fill={`url(#v2-flow-${l.c}-${l.m})`}
                className="cursor-pointer transition-opacity duration-150"
                style={{ opacity: lit(l) ? (hover ? 0.95 : 0.72) : 0.38 }}
                onMouseEnter={() => setHover(`${l.c}|${l.m}`)}
                onMouseLeave={() => setHover(null)}
                onClick={() => onPick({ category: l.c, verification: l.m })}
                role="button"
                tabIndex={0}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    onPick({ category: l.c, verification: l.m });
                  }
                }}
              >
                <title>{`${shortCat(l.c)} → ${verificationChipLabel(l.m, zh)}: ${l.k}`}</title>
              </path>
              {(h >= 26 || hover === `${l.c}|${l.m}`) && h >= 12 && (
                <text
                  x={xm}
                  y={(a + b) / 2 + h / 2 + 4}
                  textAnchor="middle"
                  className="pointer-events-none font-data font-semibold transition-[fill] duration-150"
                  fill={lit(l) ? "white" : "var(--color-muted)"}
                >
                  {l.k}
                </text>
              )}
            </g>
          );
        })}
      </g>
      {left.map((d) => (
        <g
          key={d.key}
          className="cursor-pointer"
          onMouseEnter={() => setHover(`c:${d.key}`)}
          onMouseLeave={() => setHover(null)}
          onClick={() => onPick({ category: d.key })}
        >
          <rect x={LX} y={d.y} width={NODE} height={d.h} rx={NODE / 2} fill={V2_CATEGORY_COLOR[d.key]} />
          <text
            x={LX - 8}
            y={d.y + d.h / 2}
            dominantBaseline="middle"
            textAnchor="end"
            className="fill-muted font-medium"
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
          role="button"
          tabIndex={0}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              onPick({ verification: d.key });
            }
          }}
        >
          <rect x={RX} y={d.y} width={NODE} height={d.h} rx={NODE / 2} fill={V2_VERIFICATION_COLOR[d.key]} />
          <text
            x={RX + NODE + 8}
            y={d.y + d.h / 2}
            dominantBaseline="middle"
            className="fill-muted font-medium"
          >
            {compact ? verificationBadgeLabel(d.key) : verificationChipLabel(d.key, zh)} <tspan className="font-data">{d.k}</tspan>
          </text>
        </g>
      ))}
    </svg>
  );
}

function V2PassRateWaffle({
  tasks,
  detailBase,
  onOpenTask,
}: {
  tasks: TaskIndexEntry[];
  detailBase: string;
  onOpenTask: OpenTask;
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
    <div className="catalog-distribution">
      <div className="grid grid-cols-6 gap-1 sm:gap-4">
        {bins.map((bin) => (
          <div key={bin.label} className="flex flex-col justify-end">
            <span className="mb-2 text-center font-data text-[12px] tabular-nums text-muted">
              {bin.tasks.length}
            </span>
            <div className="catalog-dots">
              {bin.tasks.map((task) => {
                const pct = passPct(task);
                return (
                  <Link
                    key={task.id}
                    href={`${detailBase}/${task.id}`}
                    onClick={(event) => onOpenTask(event, task)}
                    title={`${displayV2Title(task.title)} · ${task.trials.passed}/${task.trials.total} (${pct}%)`}
                    className="block rounded-full ring-2 ring-transparent transition-shadow hover:ring-ink/30"
                  >
                    <span
                      className="stats-pop block rounded-full"
                      style={{
                        background: categoryPaint(task.category).swatch,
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
      <div className="mt-2 grid grid-cols-6 gap-1 border-t border-line pt-1.5 sm:gap-4">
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
  onOpenTask,
  zh,
  t,
  onPick,
}: {
  tasks: TaskIndexEntry[];
  detailBase: string;
  onOpenTask: OpenTask;
  zh: boolean;
  t: Messages;
  onPick: (filters: PickFilters) => void;
}) {
  const n = tasks.length;
  const { withMc, withPvt, totalTrials } = catalogMetrics(tasks);
  const nCat = V2_CATEGORY_ORDER.filter((c) => tasks.some((task) => task.category === c)).length;
  const maxModels = Math.max(0, ...tasks.map((task) => task.models));
  const taskPassPcts = tasks
    .filter((task) => task.trials.total > 0)
    .map((task) => Math.round((task.trials.passed / task.trials.total) * 100));
  const medPassPct = median(taskPassPcts);
  const share = (count: number) => n ? `${Math.round(100 * count / n)}%` : "—";

  return (
    <div className="catalog-charts">
      <div className="catalog-caption">
        <p>{zh ? "选择类别或流向，筛选下方任务。" : "Select a category or flow to filter the tasks below."}</p>
        <p className="catalog-metrics">
          <span>{nCat} {zh ? "个类别" : nCat === 1 ? "category" : "categories"}</span>
          <span>{maxModels} {zh ? "个模型" : "models"}</span>
          <span>{totalTrials.toLocaleString("en")} {zh ? "次运行" : "trials"}</span>
          <span>PVT {share(withPvt)}</span>
          <span>MC {share(withMc)}</span>
          <span>{zh ? "单题中位数" : "Median pass rate"} {medPassPct === null ? "—" : `${medPassPct}%`}</span>
        </p>
      </div>
      <div className="catalog-figures">
        <section>
          <h2>{zh ? "电路类别" : "Circuit categories"}</h2>
          <V2CategoryDonut tasks={tasks} zh={zh} t={t} onPick={onPick} />
        </section>
        <section>
          <h2>{zh ? "电路类别与验证方式" : "Circuit category and verification"}</h2>
          <div className="relative">
            <V2VerificationFlow tasks={tasks} zh={zh} onPick={onPick} />
            {!n && <p className="absolute inset-0 grid place-items-center text-sm text-muted">
              {zh ? "当前筛选无匹配任务" : "No matching tasks"}
            </p>}
          </div>
        </section>
      </div>
      <section className="catalog-pass">
        <h2>{zh ? "任务通过率分布" : "Task pass-rate distribution"}</h2>
        <p>
          {zh
            ? "每个点代表一道题，颜色对应电路类别。按全部评测运行的通过率分组，点击圆点查看任务详情。"
            : "Each dot represents one task, grouped by trial pass rate and colored by category. Select a dot to view the task."}
        </p>
        <V2PassRateWaffle tasks={tasks} detailBase={detailBase} onOpenTask={onOpenTask} />
      </section>
    </div>
  );
}
