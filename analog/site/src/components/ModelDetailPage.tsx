import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  editionHomePath,
  editionTasksPath,
  LATEST_EDITION,
  modelDataUrl,
} from "../lib/editions";
import { releaseTitle } from "../lib/releaseLabels";
import { useLocale } from "../lib/i18n";
import { V2_EVALUATION_DATES, V2_RELEASE_DATES } from "../lib/releaseDates";
import { modelPath } from "../lib/modelRoutes";
import { Link, navigate } from "../lib/router";
import {
  formatMinutes,
  formatPassRate,
  formatPercent,
  formatTokens,
  modelVendor,
  VENDOR_NAMES,
} from "../lib/format";
import { taskCategoryLabel, V2_CATEGORY_ORDER } from "../lib/taskCategories";
import { useJson } from "../lib/useData";
import type { ModelDetail, ModelTaskScore } from "../lib/types";
import ModelIdentity from "./ModelIdentity";

type Peer = NonNullable<ModelDetail["peers"]>[number];

/** A task's shade: greener as more of its runs pass; a soft red when none did. */
function shade(task: Pick<ModelTaskScore, "passes" | "total">): string {
  if (!task.total) return "border border-dashed border-line";
  const passed = task.passes / task.total;
  if (passed === 1) return "bg-accent";
  if (passed >= 0.5) return "bg-accent/65";
  if (passed > 0) return "bg-accent/35";
  return "bg-rose/40";
}

export default function ModelDetailPage({
  id,
  edition = LATEST_EDITION.id,
  pinned = false,
}: {
  id: string;
  edition?: string;
  pinned?: boolean;
}) {
  const { t } = useLocale();
  const detail = useJson<ModelDetail>(modelDataUrl(id, edition));

  return (
    <div className="mx-auto max-w-6xl px-5 pt-6 pb-16 sm:px-8 sm:pt-10 sm:pb-24">
      <Link
        href={editionHomePath(edition, pinned)}
        className="inline-flex min-h-9 items-center gap-1.5 text-[14px] text-muted transition-colors hover:text-ink"
      >
        <span aria-hidden="true">←</span> {t.modelResultsBack}
      </Link>

      {detail.error && (
        <div className="mt-6 border-y border-rose/30 px-1 py-4">
          <p className="font-data text-base text-rose">{t.loadError}</p>
          <p className="mt-2 text-base text-muted">{detail.error}</p>
        </div>
      )}

      {!detail.data && !detail.error && <ModelLoading />}
      {detail.data && (
        <ModelResults
          key={`${edition}:${detail.data.entry.id}`}
          detail={detail.data}
          edition={edition}
          pinned={pinned}
        />
      )}
    </div>
  );
}

function ModelResults({
  detail,
  edition,
  pinned,
}: {
  detail: ModelDetail;
  edition: string;
  pinned: boolean;
}) {
  const { t, locale } = useLocale();
  const { entry, tasks } = detail;
  const evaluationDate = V2_EVALUATION_DATES[entry.id];
  const snapshotDate = V2_RELEASE_DATES[entry.model];
  const peers = detail.peers ?? [];
  const rank = 1 + peers.filter((peer) => peer.passAt1 > entry.passAt1).length;
  // Neighbours in leaderboard order, wrapping round: left of the strongest is the weakest.
  const index = peers.findIndex((peer) => peer.id === entry.id);
  const step = (offset: number) =>
    index >= 0 && peers.length > 1 ? peers[(index + offset + peers.length) % peers.length] : null;
  const previous = step(-1);
  const next = step(1);

  // Warm the browser cache with both neighbours, so stepping to them is instant.
  useEffect(() => {
    for (const peer of [previous, next]) {
      if (peer) fetch(modelDataUrl(peer.id, edition)).catch(() => {});
    }
  }, [previous, next, edition]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return;
      const peer = event.key === "ArrowLeft" ? previous : event.key === "ArrowRight" ? next : null;
      if (!peer) return;
      event.preventDefault();
      navigate(modelPath(peer.id, edition, pinned));
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [previous, next, edition, pinned]);
  const vendor = modelVendor(entry.id);
  const runs = Math.max(0, ...tasks.map((task) => task.total));
  const tasksBase = editionTasksPath(edition, pinned);
  const taskHref = (taskId: string) => `${tasksBase}/${taskId}`;
  const runHref = (taskId: string, runId: string) => `${taskHref(taskId)}/runs/${entry.id}/${runId}`;

  return (
    <>
      <header className="mt-6 sm:mt-10">
        <p className="font-data text-[11px] uppercase tracking-[0.14em] text-faint">
          {VENDOR_NAMES[vendor] ?? vendor} · {releaseTitle(edition)}
        </p>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-x-8 gap-y-2">
          <h1 className="min-w-0 max-w-full text-3xl font-bold tracking-[-0.04em] sm:text-5xl">
            <ModelIdentity
              id={entry.id}
              model={entry.model}
              effort={entry.effort}
              edition={edition}
              pinned={pinned}
              variant="heading"
            />
          </h1>
          {peers.length > 0 && (
            <div className="flex items-center gap-3">
              {previous && (
                <ModelStep
                  peer={previous}
                  edition={edition}
                  pinned={pinned}
                  label={t.modelPrevious}
                  direction="previous"
                />
              )}
              <p className="font-data text-[13px] text-muted">
                {t.modelRank}{" "}
                <span className="text-3xl font-bold tabular-nums tracking-tight text-ink">#{rank}</span>{" "}
                / {peers.length}
              </p>
              {next && (
                <ModelStep
                  peer={next}
                  edition={edition}
                  pinned={pinned}
                  label={t.modelNext}
                  direction="next"
                />
              )}
            </div>
          )}
        </div>
        {evaluationDate && (
          <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 font-data text-[12px] text-muted" data-evaluation-date={evaluationDate}>
            {snapshotDate && <span>{locale === "zh" ? "模型快照" : "Model snapshot"}: {snapshotDate}</span>}
            <span>{locale === "zh" ? "评测日期（UTC）" : "Evaluated (UTC)"}: {evaluationDate}</span>
            <span>Thinking: {entry.effort?.toUpperCase()}</span>
          </p>
        )}
      </header>

      <section className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line sm:mt-8 sm:grid-cols-[1.3fr_repeat(4,1fr)]">
        <div className="col-span-2 bg-surface p-4 sm:col-span-1 lg:p-5">
          <StatLabel>Pass@1</StatLabel>
          <p className={`${VALUE_BAND} gap-2`}>
            <span className="font-data text-4xl font-bold tabular-nums tracking-tight text-accent sm:text-5xl">
              {formatPassRate(entry.passAt1)}
            </span>
            <span className="self-end pb-2 font-data text-[12px] text-faint">±{formatPercent(entry.ci)}</span>
          </p>
          {peers.length > 1 && <RankStrip peers={peers} id={entry.id} />}
        </div>
        <Stat label={t.modelSpecScore} value={formatPercent(entry.specScore)} />
        <Stat
          label={t.modelCostPerTask}
          value={entry.avgCostUsd == null ? "—" : `$${entry.avgCostUsd.toFixed(2)}`}
        />
        <Stat label={t.modelTimePerTask} value={formatMinutes(entry.avgMinutes)} />
        <Stat label={t.modelTokensPerTask} value={formatTokens(entry.avgOutputTokens)} />
      </section>

      <TaskMap tasks={tasks} runs={runs} models={peers.length} taskHref={taskHref} />
      <TaskTable
        tasks={tasks}
        runs={runs}
        models={peers.length}
        taskHref={taskHref}
        runHref={runHref}
      />
    </>
  );
}

/** An arrow to the neighbouring model on the leaderboard; the ← and → keys do the same. */
function ModelStep({
  peer,
  edition,
  pinned,
  label,
  direction,
}: {
  peer: Peer;
  edition: string;
  pinned: boolean;
  label: string;
  direction: "previous" | "next";
}) {
  const name = `${label}: ${peer.model}${peer.effort ? ` [${peer.effort}]` : ""}`;
  return (
    <Link
      href={modelPath(peer.id, edition, pinned)}
      title={name}
      className="flex size-9 items-center justify-center rounded-lg border border-line bg-surface text-muted transition-colors hover:border-ink/30 hover:text-ink"
    >
      <svg viewBox="0 0 16 16" className="size-4" aria-hidden="true">
        <path
          d={direction === "previous" ? "M10 3.5 5.5 8l4.5 4.5" : "M6 3.5 10.5 8 6 12.5"}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className="sr-only">{name}</span>
    </Link>
  );
}

/** One-line labels over a value band of fixed height, so every figure in the row
    is centred on the same line whatever its size. */
const VALUE_BAND = "mt-1 flex h-12 items-center sm:h-14";

function StatLabel({ children }: { children: ReactNode }) {
  return (
    <p className="truncate font-data text-[10px] uppercase tracking-[0.12em] text-faint">{children}</p>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 bg-surface p-4 lg:p-5">
      <StatLabel>{label}</StatLabel>
      <p className={`${VALUE_BAND} font-data text-2xl font-semibold tabular-nums tracking-tight text-ink`}>{value}</p>
    </div>
  );
}

/** Every leaderboard model's pass@1 on one line, with this model's marker raised. */
function RankStrip({ peers, id }: { peers: Peer[]; id: string }) {
  const ordered = [...peers].sort((a, b) => Number(a.id === id) - Number(b.id === id));
  return (
    <div className="mt-4">
      <div className="relative h-4">
        <div className="absolute inset-x-0 top-1/2 h-px bg-line" />
        {ordered.map((peer) => (
          <span
            key={peer.id}
            title={`${peer.model}${peer.effort ? ` [${peer.effort}]` : ""} · ${formatPassRate(peer.passAt1)}`}
            className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full ${
              peer.id === id ? "size-3 bg-accent ring-2 ring-surface" : "size-1.5 bg-faint"
            }`}
            style={{ left: `${peer.passAt1 * 100}%` }}
          />
        ))}
      </div>
      <div className="mt-1 flex justify-between font-data text-[10px] text-faint">
        <span>0%</span>
        <span>100%</span>
      </div>
    </div>
  );
}

function groupByCategory(tasks: ModelTaskScore[]) {
  const order: string[] = [...V2_CATEGORY_ORDER];
  for (const task of tasks) if (!order.includes(task.category)) order.push(task.category);
  return order
    .map((category) => ({
      category,
      tasks: tasks
        .filter((task) => task.category === category)
        .sort((a, b) => b.passes - a.passes || b.reward - a.reward || a.title.localeCompare(b.title)),
    }))
    .filter((group) => group.tasks.length > 0);
}

function TaskMap({
  tasks,
  runs,
  models,
  taskHref,
}: {
  tasks: ModelTaskScore[];
  runs: number;
  models: number;
  taskHref: (taskId: string) => string;
}) {
  const { t } = useLocale();
  const [hovered, setHovered] = useState<ModelTaskScore | null>(null);
  const groups = groupByCategory(tasks);
  const levels = Array.from({ length: runs + 1 }, (_, i) => runs - i);

  return (
    <section className="mt-12 sm:mt-16">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-lg font-bold tracking-tight sm:text-xl">{t.modelMapTitle}</h2>
          <p className="mt-1 text-[13px] text-muted">{t.modelMapSubtitle}</p>
        </div>
        <ul className="flex flex-wrap gap-x-4 gap-y-1 font-data text-[11px] text-muted">
          {levels.map((level) => (
            <li key={level} className="flex items-center gap-1.5">
              <span className={`size-3 rounded-[3px] ${shade({ passes: level, total: runs })}`} aria-hidden="true" />
              {level}/{runs}
              <span className="text-faint">
                {tasks.filter((task) => task.total === runs && task.passes === level).length}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-6 space-y-4 sm:space-y-3" onMouseLeave={() => setHovered(null)}>
        {groups.map((group) => (
          <div
            key={group.category}
            className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 sm:grid-cols-[13rem_1fr_3.5rem]"
          >
            <div className="flex items-baseline gap-2 sm:block">
              <p className="text-[13px] font-medium text-ink">{taskCategoryLabel(group.category, t)}</p>
              <p className="font-data text-[11px] text-faint">
                {group.tasks.length} {t.modelTasks}
              </p>
            </div>
            <p className="text-right font-data text-[13px] tabular-nums text-muted sm:order-last">
              {group.tasks.filter((task) => task.passes > 0).length}/{group.tasks.length}
            </p>
            <div className="col-span-2 flex flex-wrap gap-1.5 sm:col-span-1">
              {group.tasks.map((task) => (
                <span
                  key={task.id}
                  className="flex"
                  onMouseEnter={() => setHovered(task)}
                  onFocus={() => setHovered(task)}
                >
                  <Link
                    href={taskHref(task.id)}
                    title={task.title}
                    className={`size-6 rounded-[5px] transition-transform hover:scale-110 focus-visible:scale-110 sm:size-7 ${shade(task)} ${
                      hovered?.id === task.id ? "outline-2 outline-offset-2 outline-ink/60" : ""
                    }`}
                  >
                    <span className="sr-only">{task.title}</span>
                  </Link>
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-5 flex min-h-11 items-center border-t border-line pt-3 text-[13px]">
        {hovered ? (
          <p className="min-w-0 text-muted">
            <span className="font-medium text-ink">{hovered.title}</span>
            <span className="font-data text-[12px]">
              {" · "}
              {hovered.total ? `${hovered.passes}/${hovered.total} ${t.modelRunsPassed}` : t.modelUnevaluated}
              {" · "}
              {t.modelSpecScore} {formatPercent(hovered.reward)}
              {hovered.solvedBy != null && models > 0 && (
                <>
                  {" · "}
                  {t.modelSolvedBy} {hovered.solvedBy}/{models}
                </>
              )}
            </span>
          </p>
        ) : (
          <p className="text-faint">{t.modelMapHint}</p>
        )}
      </div>
    </section>
  );
}

type Filter = "all" | "unevaluated" | number;
type Sort = "outcome" | "hardest";

function TaskTable({
  tasks,
  runs,
  models,
  taskHref,
  runHref,
}: {
  tasks: ModelTaskScore[];
  runs: number;
  models: number;
  taskHref: (taskId: string) => string;
  runHref: (taskId: string, runId: string) => string;
}) {
  const { t } = useLocale();
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<Sort>("outcome");
  const matches = (task: ModelTaskScore, value: Filter) =>
    value === "all" || (value === "unevaluated" ? task.total === 0 : task.total > 0 && task.passes === value);
  const filters: Array<{ id: Filter; label: string }> = [
    { id: "all", label: t.modelFilterAll },
    ...Array.from({ length: runs + 1 }, (_, i) => ({ id: runs - i, label: `${runs - i}/${runs}` })),
    ...(tasks.some((task) => task.total === 0) ? [{ id: "unevaluated" as const, label: t.modelUnevaluated }] : []),
  ];
  const hasDifficulty = models > 0 && tasks.some((task) => task.solvedBy != null);
  const rows = useMemo(
    () =>
      tasks
        .filter((task) => matches(task, filter))
        .sort((a, b) =>
          sort === "hardest" && hasDifficulty
            ? (a.solvedBy ?? 0) - (b.solvedBy ?? 0) || b.passes - a.passes
            : b.passes - a.passes || b.reward - a.reward || a.title.localeCompare(b.title),
        ),
    [tasks, filter, sort, hasDifficulty],
  );

  return (
    <section className="mt-12 sm:mt-16">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <h2 className="text-lg font-bold tracking-tight sm:text-xl">{t.modelTasksTitle}</h2>
        <div className="flex flex-wrap items-center gap-2">
          <Segmented>
            {filters.map((item) => (
              <SegmentButton
                key={String(item.id)}
                active={filter === item.id}
                onClick={() => setFilter(item.id)}
              >
                {item.label}{" "}
                <span className="text-faint">{tasks.filter((task) => matches(task, item.id)).length}</span>
              </SegmentButton>
            ))}
          </Segmented>
          {hasDifficulty && (
            <Segmented>
              <SegmentButton active={sort === "outcome"} onClick={() => setSort("outcome")}>
                {t.modelSortOutcome}
              </SegmentButton>
              <SegmentButton active={sort === "hardest"} onClick={() => setSort("hardest")}>
                {t.modelSortHardest}
              </SegmentButton>
            </Segmented>
          )}
        </div>
      </div>

      <div className="mt-4 border-t border-line">
        <div className="hidden grid-cols-[4.5rem_1fr_11rem_8rem_5.5rem] gap-4 border-b border-line py-2 font-data text-[10px] uppercase tracking-[0.12em] text-faint sm:grid">
          <span>{t.modelColRuns}</span>
          <span>{t.modelColTask}</span>
          <span>{t.modelColCategory}</span>
          <span>{t.modelSpecScore}</span>
          <span className="text-right">{hasDifficulty ? t.modelSolvedBy : ""}</span>
        </div>
        {rows.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted">{t.modelNoTasks}</p>
        ) : (
          rows.map((task) => (
            <div
              key={task.id}
              className="grid grid-cols-[4.5rem_1fr] items-center gap-x-4 gap-y-0.5 border-b border-line-soft py-2.5 transition-colors hover:bg-raised/40 sm:grid-cols-[4.5rem_1fr_11rem_8rem_5.5rem]"
            >
              <div className="row-span-2 flex gap-1 sm:row-span-1">
                {task.attempts.map((attempt) => {
                  const label = `${attempt.rollout}: ${attempt.pass ? "pass" : `${formatPercent(attempt.reward)} spec`}`;
                  const pip = `block size-3.5 rounded-[3px] ${
                    attempt.pass ? "bg-accent" : "bg-rose/40"
                  }`;
                  return attempt.runId ? (
                    <Link key={attempt.rollout} href={runHref(task.id, attempt.runId)} title={label} className={pip}>
                      <span className="sr-only">{label}</span>
                    </Link>
                  ) : (
                    <span key={attempt.rollout} title={label} className={pip} />
                  );
                })}
              </div>
              <Link
                href={taskHref(task.id)}
                title={task.title}
                className="min-w-0 truncate text-[14px] text-ink transition-colors hover:text-accent"
              >
                {task.title}
              </Link>
              <p className="truncate text-[12px] text-muted sm:hidden">
                {formatPercent(task.reward)} {t.modelSpecScore.toLowerCase()}
                {hasDifficulty && ` · ${t.modelSolvedBy.toLowerCase()} ${task.solvedBy}/${models}`}
              </p>
              <span className="hidden truncate text-[12px] text-muted sm:block">
                {taskCategoryLabel(task.category, t)}
              </span>
              <span className="hidden items-center gap-2 font-data text-[12px] tabular-nums text-muted sm:flex">
                <span className="h-1 w-14 shrink-0 overflow-hidden rounded-full bg-raised">
                  <span className="block h-full rounded-full bg-accent/60" style={{ width: formatPercent(task.reward) }} />
                </span>
                {formatPercent(task.reward)}
              </span>
              <span className="hidden text-right font-data text-[12px] tabular-nums text-muted sm:block">
                {hasDifficulty ? `${task.solvedBy}/${models}` : ""}
              </span>
            </div>
          ))
        )}
      </div>
    </section>
  );
}

function Segmented({ children }: { children: ReactNode }) {
  return (
    <div className="flex max-w-full overflow-x-auto rounded-lg border border-line p-0.5 font-data text-[11px]">
      {children}
    </div>
  );
}

function SegmentButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`shrink-0 rounded-md px-2.5 py-1.5 transition-colors ${
        active ? "bg-raised text-ink" : "text-muted hover:text-ink"
      }`}
    >
      {children}
    </button>
  );
}

function ModelLoading() {
  return (
    <div className="mt-10 space-y-4" aria-busy="true">
      <div className="h-10 w-72 animate-pulse bg-raised/50" />
      <div className="h-32 w-full animate-pulse rounded-xl bg-raised/40" />
      <div className="h-48 w-full animate-pulse bg-raised/30" />
    </div>
  );
}
