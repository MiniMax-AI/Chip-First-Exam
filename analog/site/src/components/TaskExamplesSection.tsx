import RightOutlined from "@ant-design/icons/es/icons/RightOutlined";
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
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {preview.map((task) => (
          <li key={task.id} className="min-w-0">
            <Link
              href={`${tasksPath}/${task.id}`}
              className="group flex h-full flex-col rounded-lg border border-line bg-surface px-4 py-4 transition-colors hover:bg-bg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink sm:px-5 sm:py-5"
            >
              <h3 className="truncate text-[15px] font-semibold leading-snug tracking-tight group-hover:text-accent-ink">
                {task.title}
              </h3>
              <p className="mt-1.5 line-clamp-3 flex-1 text-[13px] leading-snug text-pretty text-muted">
                {task.description}
              </p>
              <TaskAuthors
                authors={task.authors}
                className="mt-2 block truncate font-data text-xs text-muted"
              />
              <div className="mt-auto flex items-center justify-between gap-3 pt-3 font-data text-xs text-muted">
                <span className="truncate">{task.id}</span>
                {task.category && (
                  <span className="shrink-0 uppercase tracking-[0.04em]">
                    {taskCategoryLabel(task.category, t)}
                  </span>
                )}
              </div>
            </Link>
          </li>
        ))}
      </ul>
      <div className="mt-5 flex justify-center">
        <Link href={tasksPath} className="cfe-action cfe-action-lg">
          {allLabel}
          <RightOutlined aria-hidden="true" className="text-xs" />
        </Link>
      </div>
    </section>
  );
}
