import SectionHeading from "./SectionHeading";
import { editionTasksPath, LATEST_EDITION, tasksIndexDataUrl } from "../lib/editions";
import { useLocale } from "../lib/i18n";
import { Link } from "../lib/router";
import { useJson } from "../lib/useData";
import type { TaskIndex } from "../lib/types";
import { taskCategoryLabel } from "../lib/taskCategories";
import TaskAuthors from "./TaskAuthors";

const PREVIEW_COUNT = 6;

export default function TaskExamplesSection({
  edition = LATEST_EDITION.id,
  pinned = false,
}: {
  edition?: string;
  pinned?: boolean;
}) {
  const { t } = useLocale();
  const tasksPath = editionTasksPath(edition, pinned);
  const index = useJson<TaskIndex>(tasksIndexDataUrl(edition));
  if (index.error || !index.data?.tasks.length) return null;

  const tasks = index.data.tasks;
  const preview = tasks.slice(0, PREVIEW_COUNT);
  const allLabel = t.allTasksLink.replace("{count}", String(tasks.length));

  return (
    <section>
      <SectionHeading title={t.taskExamplesTitle} />
      <ul className="grid grid-cols-1 border-t border-l border-line sm:grid-cols-2 lg:grid-cols-3">
        {preview.map((task) => (
          <li key={task.id} className="border-r border-b border-line">
            <Link
              href={`${tasksPath}/${task.id}`}
              className="group flex h-full flex-col px-4 py-4 transition-colors hover:bg-raised/35 sm:px-5 sm:py-5"
            >
              <h3 className="truncate text-[15px] font-semibold leading-snug tracking-tight group-hover:text-accent">
                {task.title}
              </h3>
              <p className="mt-1.5 line-clamp-3 flex-1 text-[13px] leading-snug text-pretty text-muted">
                {task.description}
              </p>
              <TaskAuthors
                authors={task.authors}
                className="mt-2 block truncate font-data text-[11px] text-faint"
              />
              <div className="mt-auto flex items-center justify-between gap-3 pt-3 font-data text-[11px] text-faint">
                <span className="truncate">{task.id}</span>
                {task.category && (
                  <span className="shrink-0 uppercase tracking-[0.12em]">
                    {taskCategoryLabel(task.category, t)}
                  </span>
                )}
              </div>
            </Link>
          </li>
        ))}
      </ul>
      <Link
        href={tasksPath}
        className="mt-6 inline-flex h-10 items-center gap-1.5 border border-line px-4 text-sm text-muted transition-colors hover:border-ink/30 hover:bg-raised/35 hover:text-ink"
      >
        {allLabel}
        <ArrowRightIcon />
      </Link>
    </section>
  );
}

function ArrowRightIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="size-4"
    >
      <path d="M5 12h14" />
      <path d="m12 5 7 7-7 7" />
    </svg>
  );
}
