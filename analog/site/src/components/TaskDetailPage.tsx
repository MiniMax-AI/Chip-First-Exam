import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { LATEST_EDITION, taskDetailDataUrl, tasksIndexDataUrl } from "../lib/editions";
import { releaseTitle } from "../lib/releaseLabels";
import DOMPurify from "dompurify";
import { marked } from "marked";
import FileExplorer from "./FileExplorer";
import ModelIdentity from "./ModelIdentity";
import { useLocale } from "../lib/i18n";
import { Link, navigate } from "../lib/router";
import { taskCategoryLabel } from "../lib/taskCategories";
import { prefetchJson, useJson } from "../lib/useData";
import type { TaskDetail, TaskFileStat, TaskIndex, TaskModelResult } from "../lib/types";
import TaskAuthors from "./TaskAuthors";
import ReferenceResultSection from "./ReferenceResultSection";
import TaskSchematic from "./TaskSchematic";

const NAV_LINK =
  "inline-flex min-h-9 items-center gap-1.5 text-[15px] text-muted transition-colors hover:text-ink";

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
  const { t } = useLocale();
  const listHref = tasksPath;
  const task = useJson<TaskDetail>(taskDetailDataUrl(id, edition));
  const index = useJson<TaskIndex>(tasksIndexDataUrl(edition));
  const tasks = index.data?.tasks;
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
      const el = event.target as HTMLElement | null;
      const tag = el?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || el?.isContentEditable) {
        return;
      }
      const targetHref = event.key === "ArrowLeft" ? prevHref : nextHref;
      if (!targetHref) return;
      event.preventDefault();
      preservedScrollRef.current = window.scrollY;
      navigate(targetHref, { preserveScroll: true });
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [prevHref, nextHref]);

  useLayoutEffect(() => {
    if (preservedScrollRef.current === null || !task.data) return;
    const y = preservedScrollRef.current;
    if (task.data.id === id) {
      preservedScrollRef.current = null;
    }
    window.scrollTo({ top: y, left: 0, behavior: "instant" });
  }, [id, task.data]);

  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 pb-16 sm:px-8 sm:pt-10 sm:pb-24">
      <div className="grid grid-cols-3 items-center gap-2">
        {prev && prevHref ? (
          <Link href={prevHref} title={prev.title} className={NAV_LINK}>
            <span aria-hidden="true">←</span> {t.previousTask}
          </Link>
        ) : (
          <span className={`${NAV_LINK} pointer-events-none text-faint`} aria-disabled="true">
            <span aria-hidden="true">←</span> {t.previousTask}
          </span>
        )}
        <Link href={listHref} className={`${NAV_LINK} justify-self-center`}>
          <span aria-hidden="true">↑</span> {t.backToTasks}
        </Link>
        {next && nextHref ? (
          <Link href={nextHref} title={next.title} className={`${NAV_LINK} justify-self-end`}>
            {t.nextTask} <span aria-hidden="true">→</span>
          </Link>
        ) : (
          <span className={`${NAV_LINK} pointer-events-none justify-self-end text-faint`} aria-disabled="true">
            {t.nextTask} <span aria-hidden="true">→</span>
          </span>
        )}
      </div>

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
      <div className="mt-4 flex flex-wrap items-start gap-x-4 gap-y-1 font-data text-[11px] text-faint sm:mt-6 sm:flex-nowrap sm:text-[13px]">
        <p className="min-w-0 flex-1 basis-full sm:basis-auto">
          <span className="hidden sm:inline">{releaseTitle(edition)} · Task · </span>
          <span className="break-all text-muted">{task.id}</span>
        </p>
        <TaskAuthors authors={task.authors} className="ml-auto shrink-0 text-right" />
      </div>
      <h1 className="mt-1.5 text-[1.35rem] font-bold tracking-[-0.025em] leading-snug sm:mt-2 sm:text-[2rem]">
        {task.title}
      </h1>

      <div className="mt-3 flex flex-wrap items-center gap-1.5 font-data text-[11px] sm:mt-4 sm:text-[12px]">
        {task.category && (
          <span className="bg-raised px-1.5 py-0.5 text-accent">
            {taskCategoryLabel(task.category, t)}
          </span>
        )}
        {task.language && (
          <span className="bg-raised px-1.5 py-0.5 text-muted">{task.language}</span>
        )}
        {task.keywords.map((keyword) => (
          <span key={keyword} className="bg-raised px-1.5 py-0.5 text-faint">
            {keyword}
          </span>
        ))}
      </div>

      <TaskSchematic key={`${edition}:${task.id}`} id={task.id} title={task.title} edition={edition} />

      <ReferenceResultSection result={task.referenceResult} />

      <section className="mt-8 sm:mt-12">
        <div className="mb-3">
          <h2 className="text-lg font-bold tracking-tight sm:text-2xl">{t.taskInstruction}</h2>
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
    <section className="mt-8 sm:mt-12">
      <div className="sticky top-12 z-20 -mx-4 border-y border-line bg-bg/90 backdrop-blur-sm sm:static sm:z-auto sm:mx-0 sm:bg-transparent sm:backdrop-blur-none">
        <div className="flex gap-x-1 overflow-x-auto overscroll-x-contain px-4 font-data text-[13px] [-ms-overflow-style:none] [scrollbar-width:none] sm:flex-wrap sm:gap-x-6 sm:gap-y-1.5 sm:overflow-visible sm:px-1 sm:py-2.5 sm:text-[14px] [&::-webkit-scrollbar]:hidden">
          {hasTrials && (
            <button
              onClick={() => toggle("trials")}
              aria-expanded={trialsActive}
              className={`shrink-0 px-2 py-2.5 transition-colors sm:px-0 sm:py-0 ${
                trialsActive ? "text-accent" : "text-muted hover:text-ink"
              }`}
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
                className={`shrink-0 px-2 py-2.5 transition-colors sm:px-0 sm:py-0 ${
                  active ? "text-accent" : "text-muted hover:text-ink"
                }`}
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
