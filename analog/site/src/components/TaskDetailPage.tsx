import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import theme from "antd/es/theme";
import { foundations } from "../design-system/foundations";
import { LATEST_EDITION, taskDetailDataUrl, tasksIndexDataUrl } from "../lib/editions";
import { releaseTitle } from "../lib/releaseLabels";
import DOMPurify from "dompurify";
import { marked } from "marked";
import FileExplorer from "./FileExplorer";
import ModelIdentity from "./ModelIdentity";
import { useLocale } from "../lib/i18n";
import { replacePageLocale } from "../lib/pageLocation";
import { Link, navigate, replace } from "../lib/router";
import { taskCategoryLabel, verificationBadgeLabel, v2VerificationMode } from "../lib/taskCategories";
import { prefetchJson, useJson } from "../lib/useData";
import type { TaskDetail, TaskFileStat, TaskIndex, TaskModelResult } from "../lib/types";
import TaskAuthors from "./TaskAuthors";
import ReferenceResultSection from "./ReferenceResultSection";
import TaskSchematic from "./TaskSchematic";
import ArrowLeftOutlined from "@ant-design/icons/es/icons/ArrowLeftOutlined";
import CopyOutlined from "@ant-design/icons/es/icons/CopyOutlined";
import CheckOutlined from "@ant-design/icons/es/icons/CheckOutlined";
import TaskChevron from "./TaskChevron";
import { catalogTaskIds, isPlainClick, taskSequence } from "../lib/taskNavigation";

const NAV_LINK = "inline-flex size-8 items-center justify-center rounded-md border border-line text-ink transition-colors hover:bg-raised aria-disabled:pointer-events-none aria-disabled:text-faint aria-disabled:opacity-50 max-sm:size-9";

export default function TaskDetailPage({
  id,
  edition = LATEST_EDITION.id,
  pinned = false,
  tasksPath = "/tasks",
}: {
  id: string;
  edition?: string;
  pinned?: boolean;
  tasksPath?: string;
}) {
  const { t, locale } = useLocale();
  const zh = locale === "zh";
  const { token } = theme.useToken();
  const detailStyle = useMemo(() => {
    const { color, typography, radius, space } = foundations(token);
    return {
      ...Object.fromEntries(Object.entries(color).map(([key, value]) => [`--cfe-${key}`, value])),
      ...Object.fromEntries(Object.entries(typography).flatMap(([key, value]) => [
        [`--detail-${key}`, `${value.size}px`], [`--detail-${key}-line`, `${value.line}px`],
      ])),
      "--detail-radius": `${radius.large}px`,
      "--detail-section-gap": `${space[7]}px`,
    } as CSSProperties;
  }, [token]);
  const listHref = tasksPath;
  const task = useJson<TaskDetail>(taskDetailDataUrl(id, edition));
  const index = useJson<TaskIndex>(tasksIndexDataUrl(edition));
  const sequence = catalogTaskIds(tasksPath);
  const fromCatalog = sequence?.includes(id);
  const tasks = useMemo(
    () => index.data && taskSequence(index.data.tasks, id, sequence),
    [index.data, id, sequence],
  );
  const position = tasks?.findIndex((entry) => entry.id === id) ?? -1;
  const prev = position > 0 ? tasks?.[position - 1] : undefined;
  const next = position >= 0 ? tasks?.[position + 1] : undefined;
  const prevHref = prev ? `${listHref}/${prev.id}` : null;
  const nextHref = next ? `${listHref}/${next.id}` : null;
  const preservedScrollRef = useRef<number | null>(null);

  useEffect(() => {
    if (prev) prefetchJson(taskDetailDataUrl(prev.id, edition));
    if (next) prefetchJson(taskDetailDataUrl(next.id, edition));
  }, [prev, next, edition]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.defaultPrevented ||
        event.isComposing ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        event.shiftKey
      ) {
        return;
      }
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      if (document.querySelector('.task-schematic [aria-expanded="true"]')) return;
      const el = event.target as HTMLElement | null;
      const tag = el?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || el?.isContentEditable) {
        return;
      }
      const targetHref = event.key === "ArrowLeft" ? prevHref : nextHref;
      if (!targetHref) return;
      event.preventDefault();
      preservedScrollRef.current = window.scrollY;
      if (fromCatalog) replace(targetHref, { state: history.state, preserveScroll: true });
      else navigate(targetHref, { preserveScroll: true });
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [prevHref, nextHref, fromCatalog]);

  useLayoutEffect(() => {
    if (preservedScrollRef.current === null || !task.data) return;
    const y = preservedScrollRef.current;
    if (task.data.id === id) {
      preservedScrollRef.current = null;
    }
    window.scrollTo({ top: y, left: 0, behavior: "instant" });
  }, [id, task.data]);

  function step(direction: "left" | "right", href: string | null, title?: string) {
    const label = direction === "left" ? t.previousTask : t.nextTask;
    const icon = <TaskChevron direction={direction} />;
    return href ? (
      <Link
        href={href}
        title={title}
        className={NAV_LINK}
        onClick={(event) => {
          if (!fromCatalog || !isPlainClick(event)) return;
          event.preventDefault();
          // Keep a single detail entry so browser Back always reaches the catalog.
          replace(href, { state: history.state });
        }}
      >
        {icon}<span className="sr-only">{label}</span>
      </Link>
    ) : (
      <span className={NAV_LINK} aria-disabled="true">
        {icon}<span className="sr-only">{label}</span>
      </span>
    );
  }

  return (
    <div className="task-detail mx-auto max-w-6xl px-4 pt-5 pb-16 sm:px-8 sm:pt-7 sm:pb-24" style={detailStyle}>
      <nav className="task-detail-nav flex items-center justify-between gap-2" aria-label={zh ? "任务导航" : "Task navigation"}>
        <Link
          href={listHref}
          className="inline-flex items-center gap-2 py-2 text-sm font-semibold text-muted hover:text-ink"
          onClick={(event) => {
            if (!fromCatalog || !isPlainClick(event)) return;
            event.preventDefault();
            // The in-page return link carries the current language. Native Back
            // independently follows the language in the historical URL.
            window.addEventListener("popstate", () => {
              if (history.state?.taskCatalog?.tasksPath === tasksPath) replacePageLocale(locale);
            }, { once: true, capture: true });
            history.back();
          }}
        >
          <ArrowLeftOutlined aria-hidden />
          <span className="hidden sm:inline">{zh ? "返回任务列表" : "Back to Tasks"}</span>
          <span className="sm:hidden">{t.backToTasks}</span>
        </Link>
        <div className="flex items-center gap-1.5">
          {tasks && position >= 0 && (
            <span className="mr-2 text-sm tabular-nums text-muted" aria-live="polite">
              <strong className="font-semibold text-ink">{position + 1}</strong> / {tasks.length}
            </span>
          )}
          {step("left", prevHref, prev?.title)}
          {step("right", nextHref, next?.title)}
        </div>
      </nav>

      {task.error && (
        <div className="mt-6 border-y border-rose/30 px-1 py-4">
          <p className="font-data text-base text-rose">{t.loadError}</p>
          <p className="mt-2 text-base text-muted">{task.error}</p>
        </div>
      )}

      {task.data && (
        <TaskBody
          task={task.data}
          edition={edition}
          pinned={pinned}
          tasksPath={listHref}
        />
      )}
    </div>
  );
}

function TaskId({ id }: { id: string }) {
  const { locale } = useLocale();
  const zh = locale === "zh";
  const [status, setStatus] = useState<"idle" | "copied" | "manual">("idle");
  useEffect(() => {
    if (status === "idle") return;
    const timer = window.setTimeout(() => setStatus("idle"), 2000);
    return () => window.clearTimeout(timer);
  }, [status]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(id);
      setStatus("copied");
    } catch {
      setStatus("manual");
    }
  }

  const label = zh ? "复制任务 ID" : "Copy task ID";
  return (
    <div className="mt-2 flex flex-wrap items-center gap-x-1.5 text-xs text-muted">
      <code className="min-w-0 max-w-[calc(100%-2rem)] select-all break-all">{id}</code>
      <button type="button" className="inline-flex size-6 items-center justify-center rounded hover:bg-raised hover:text-ink"
        aria-label={label} title={label} onClick={copy}>
        {status === "copied" ? <CheckOutlined className="text-accent-ink" /> : <CopyOutlined />}
      </button>
      <span role="status">
        {status === "copied" && (zh ? "已复制" : "Copied")}
        {status === "manual" && (zh ? "请手动复制任务 ID" : "Select the task ID to copy manually")}
      </span>
    </div>
  );
}

function TaskBody({
  task,
  edition,
  pinned,
  tasksPath,
}: {
  task: TaskDetail;
  edition: string;
  pinned: boolean;
  tasksPath: string;
}) {
  const { t } = useLocale();
  const instructionHtml = useMemo(
    () =>
      DOMPurify.sanitize(marked.parse(task.instruction, { async: false }), {
        USE_PROFILES: { html: true },
        FORBID_TAGS: ["style"],
        FORBID_ATTR: ["style"],
      }),
    [task.instruction],
  );

  return (
    <>
      <header className="mt-5 sm:mt-6">
        <h1 className="text-2xl leading-snug font-bold tracking-[-0.025em] text-balance [overflow-wrap:anywhere] sm:text-[2rem] sm:leading-tight">
          {task.title}
        </h1>
        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs font-semibold">
          {task.category && (
            <span className="rounded-md border border-accent/20 bg-accent-soft/60 px-2 py-1 text-accent-ink">
              {taskCategoryLabel(task.category, t)}
            </span>
          )}
          <span className="rounded-md border border-line bg-raised/60 px-2 py-1 text-muted">
            {verificationBadgeLabel(v2VerificationMode(task))}
          </span>
          <TaskAuthors authors={task.authors} className="ml-auto text-xs font-medium text-muted" />
        </div>
        <TaskId key={task.id} id={task.id} />
        <p className="mt-1 text-xs leading-relaxed text-muted">
          <span className="whitespace-nowrap">{releaseTitle(edition)}</span>
          {task.language && <span className="uppercase"> · {task.language}</span>}
          {task.keywords.length > 0 && <> · {task.keywords.join(", ")}</>}
        </p>
      </header>

      <TaskSchematic key={`${edition}:${task.id}`} id={task.id} title={task.title} edition={edition} />

      <ReferenceResultSection result={task.referenceResult} />

      <section>
        <div className="mb-3">
          <h2>{t.taskInstruction}</h2>
        </div>
        <div
          className="markdown border-t border-line pt-1"
          dangerouslySetInnerHTML={{ __html: instructionHtml }}
        />
      </section>

      <ArtifactsSection task={task} edition={edition} pinned={pinned} tasksPath={tasksPath} />
    </>
  );
}

type ArtifactKey = "trials" | "tests" | "solution" | "toml";

const FILE_TABS: Array<{ key: ArtifactKey; label: string; dir?: "tests" | "solution" }> = [
  { key: "solution", label: "Reference circuit", dir: "solution" },
  { key: "toml", label: "task.toml" },
  { key: "tests", label: "Testbench SPICE", dir: "tests" },
];

const HASH_TO_TAB: Record<string, ArtifactKey> = {
  "#trials": "trials",
  "#verifier": "tests",
  "#solution": "solution",
  "#task-toml": "toml",
};

function ArtifactsSection({
  task,
  edition,
  pinned,
  tasksPath,
}: {
  task: TaskDetail;
  edition: string;
  pinned: boolean;
  tasksPath: string;
}) {
  const { t } = useLocale();
  const hasTrials = task.results.trials.total > 0 || task.results.models.length > 0;

  const filesFor = (key: ArtifactKey): TaskFileStat[] => {
    if (key === "trials") return [];
    if (key === "toml") return [{ path: "task.toml", lines: 0, content: task.taskToml ?? "" }];
    return task.files[key] ?? [];
  };

  const [open, setOpen] = useState<{ tab: ArtifactKey; path: string } | null>(() => {
    const tab = HASH_TO_TAB[window.location.hash];
    if (tab === "trials" && hasTrials) return { tab, path: "" };
    const first = tab ? filesFor(tab)[0] : undefined;
    if (tab && first) return { tab, path: first.path };
    if (hasTrials) return { tab: "trials", path: "" };
    const defaultTab: ArtifactKey = "solution";
    const defaultFile = filesFor(defaultTab)[0];
    return defaultFile
      ? { tab: defaultTab, path: defaultFile.path }
      : { tab: "toml", path: "task.toml" };
  });

  function toggle(key: ArtifactKey) {
    if (open?.tab === key) {
      setOpen(null);
      return;
    }
    if (key === "trials") {
      setOpen({ tab: key, path: "" });
      return;
    }
    const first = filesFor(key)[0];
    setOpen(first ? { tab: key, path: first.path } : null);
  }

  const trialsActive = open?.tab === "trials";

  return (
    <section>
      <div className="sticky top-[var(--header-height)] z-20 -mx-4 border-b border-line bg-bg/95 backdrop-blur-sm sm:static sm:z-auto sm:mx-0 sm:bg-transparent sm:backdrop-blur-none">
        <div className="cfe-tab-row cfe-file-tabs px-4 sm:flex-wrap sm:px-0">
          {hasTrials && (
            <button
              onClick={() => toggle("trials")}
              aria-expanded={trialsActive}
              type="button"
            >
              {t.trialsLabel}
              <span className="ml-1.5 font-semibold text-ink">
                {task.results.trials.passed}/{task.results.trials.total}
              </span>
            </button>
          )}
          {FILE_TABS.map(({ key, label, dir }) => {
            const files = dir ? task.files[dir] : null;
            const active = open?.tab === key;
            const fileCount = files?.length ?? 0;
            const lineCount = files?.reduce((sum, file) => sum + file.lines, 0) ?? 0;
            const statsTitle = files
              ? `${fileCount} ${fileCount === 1 ? "File" : "Files"} · ${lineCount} ${lineCount === 1 ? "Line" : "Lines"}`
              : undefined;
            return (
              <button
                key={key}
                onClick={() => toggle(key)}
                aria-expanded={active}
                title={statsTitle}
                type="button"
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {trialsActive && (
        <ul className="border-b border-line">
          {task.results.models.map((model) => (
            <ModelRow
              key={model.id}
              model={model}
              taskId={task.id}
              edition={edition}
              pinned={pinned}
              tasksPath={tasksPath}
            />
          ))}
        </ul>
      )}
      {open && !trialsActive && (
        <div className="border-b border-line">
          <FileExplorer
            files={filesFor(open.tab)}
            selectedPath={open.path}
            onSelect={(path) => setOpen({ tab: open.tab, path })}
          />
        </div>
      )}
    </section>
  );
}

function ModelRow({
  model,
  taskId,
  edition,
  pinned,
  tasksPath,
}: {
  model: TaskModelResult;
  taskId: string;
  edition: string;
  pinned: boolean;
  tasksPath: string;
}) {
  const { t } = useLocale();
  return (
    <li className="grid grid-cols-[minmax(0,11.5rem)_minmax(0,1fr)_auto] items-center gap-x-3 border-b border-line-soft px-1 py-2.5 last:border-0 sm:grid-cols-[16rem_minmax(0,1fr)_auto] sm:gap-x-4 lg:grid-cols-[20rem_minmax(0,1fr)_auto]">
      <ModelIdentity id={model.id} model={model.model} effort={model.effort} edition={edition} pinned={pinned} />
      <span className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1 font-data text-[13px]">
        {model.trials.map((trial) => {
          const runId = `run-${trial.rollout.replace(/^R/i, "")}`;
          return (
            <Link
              key={trial.rollout}
              href={`${tasksPath}/${taskId}/runs/${model.id}/${runId}`}
              title={`${trial.rollout} · reward ${trial.reward}`}
              className={`underline-offset-2 hover:underline ${
                trial.pass ? "text-accent" : "text-rose"
              }`}
            >
              {trial.pass ? t.trialPass : t.trialFail}
            </Link>
          );
        })}
      </span>
      <span className="font-data text-[13px] tabular-nums text-muted sm:text-[14px]">
        {model.passed}/{model.total}
      </span>
    </li>
  );
}
