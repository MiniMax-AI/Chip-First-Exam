import { useEffect, useId, useRef, useState } from "react";
import { EDITIONS, LATEST_EDITION, leaderboardDataUrl } from "../lib/editions";
import { useLocale } from "../lib/i18n";
import { SITE_NAME, TRACK_NAME } from "../lib/releaseLabels";
import LanguageSwitch from "./LanguageSwitch";
import { Link } from "../lib/router";
import { TASKS_PATH } from "../lib/taskRoutes";
import type { Leaderboard } from "../lib/types";
import { useJson } from "../lib/useData";

export default function Header({
  edition = LATEST_EDITION.id,
  onEditionChange,
  homeHref = "/",
  tasksHref = TASKS_PATH,
  leaderboardUrl = leaderboardDataUrl(edition),
  wide = false,
}: {
  edition?: string;
  onEditionChange?: (nextEdition: string) => void;
  homeHref?: string;
  tasksHref?: string;
  leaderboardUrl?: string | null;
  wide?: boolean;
}) {
  const { t } = useLocale();
  const taskCount = useJson<Leaderboard>(leaderboardUrl).data?.stats.tasks;

  return (
    <header className="sticky top-0 z-50 border-b border-line-soft bg-bg/80 backdrop-blur-md">
      <div
        className={`mx-auto flex h-12 ${
          wide ? "max-w-[90rem]" : "max-w-6xl"
        } items-center justify-between gap-3 px-5 sm:px-8 min-[880px]:grid min-[880px]:grid-cols-[1fr_auto_1fr]`}
      >
        <div className="flex min-w-0 items-center gap-1.5 justify-self-start">
          <Link href={homeHref} className="flex min-w-0 items-center gap-2">
            <svg width="18" height="18" viewBox="0 0 32 32" aria-hidden="true" className="shrink-0">
              <rect width="32" height="32" rx="6" fill="var(--color-raised)" />
              <path
                d="M4 16h5l3-8 4 16 3-8h9"
                fill="none"
                stroke="var(--color-accent)"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span className="hidden truncate text-[13px] font-semibold tracking-tight min-[420px]:inline">
              {SITE_NAME}
            </span>
          </Link>
          <EditionControl edition={edition} onEditionChange={onEditionChange} />
        </div>
        <Link
          href={tasksHref}
          className="flex h-8 shrink-0 items-center gap-1.5 justify-self-center rounded-md bg-accent-soft px-3 text-[13px] font-semibold text-accent-ink transition-colors hover:bg-accent-soft-hover"
        >
          <FolderIcon />
          <span>{t.navTasks}</span>
          {taskCount != null && (
            <b className="font-medium tabular-nums text-accent">{taskCount}</b>
          )}
        </Link>
        <div className="flex shrink-0 items-center gap-1 justify-self-end sm:gap-4">
          <nav className="flex items-center gap-1 text-[13px] text-muted sm:gap-4">
            <Link
              href="/changelog"
              title={t.navChangelog}
              className="flex size-10 items-center justify-center transition-colors hover:text-ink sm:h-auto sm:w-auto sm:justify-start"
            >
              <ChangeLogIcon className="sm:hidden" />
              <span className="hidden sm:inline">{t.navChangelog}</span>
            </Link>
            <a
              href="https://arxiv.org/abs/2609.33356"
              target="_blank"
              rel="noreferrer"
              aria-label="arXiv"
              className="hidden items-center justify-center transition-colors hover:text-ink sm:flex"
            >
              <span>{t.navArxiv}</span>
            </a>
            <a
              href="https://github.com/MiniMax-AI/Chip-First-Exam"
              target="_blank"
              rel="noreferrer"
              aria-label="GitHub"
              className="flex size-10 items-center justify-center transition-colors hover:text-ink sm:h-auto sm:w-auto sm:justify-start"
            >
              <GitHubIcon className="sm:hidden" />
              <span className="hidden sm:inline">{t.navGitHub}</span>
            </a>
          </nav>
          <LanguageSwitch />
        </div>
      </div>
    </header>
  );
}

/** Static badge while only one YYMM edition exists; dropdown switcher once 2+ editions are registered. */
function EditionControl({
  edition,
  onEditionChange,
}: {
  edition: string;
  onEditionChange?: (nextEdition: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: PointerEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  if (EDITIONS.length <= 1 || !onEditionChange) {
    return (
      <span className="rounded-md bg-raised px-1.5 py-0.5 font-data text-[11px] text-muted">
        {TRACK_NAME} · {edition}
      </span>
    );
  }

  return (
    <div ref={rootRef} className="relative shrink-0">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((v) => !v)}
        className={`flex h-7 items-center gap-1 rounded-md px-1.5 font-data text-[11px] transition-colors hover:bg-raised hover:text-ink ${
          open ? "bg-raised text-ink" : "bg-raised/60 text-muted"
        }`}
      >
        <span>{TRACK_NAME} · {edition}</span>
        <svg aria-hidden="true" viewBox="0 0 12 12" className={`size-3.5 transition-transform ${open ? "rotate-180" : ""}`}>
          <path d="m3 4.5 3 3 3-3" fill="none" stroke="currentColor" strokeWidth="1.25" />
        </svg>
      </button>
      {open && (
        <div
          id={menuId}
          role="listbox"
          className="absolute top-full left-0 mt-1.5 w-36 border border-line bg-surface p-1 shadow-[0_16px_40px_rgb(0_0_0/0.28)]"
        >
          {EDITIONS.map((item) => {
            const active = item.id === edition;
            return (
              <button
                key={item.id}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => {
                  setOpen(false);
                  onEditionChange(item.id);
                }}
                className={`flex w-full items-center justify-between px-3 py-2 text-left font-data text-[12px] font-semibold transition-colors ${
                  active ? "bg-accent-soft/60 text-accent" : "text-muted hover:bg-raised/70"
                }`}
              >
                <span>{item.id}</span>
                {item.id === LATEST_EDITION.id && (
                  <span className="text-[10px] font-normal text-faint">latest</span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function FolderIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
      <path d="M3 7.5A2.5 2.5 0 0 1 5.5 5H9l2 2.5h7.5A2.5 2.5 0 0 1 21 10v7.5a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5z" />
    </svg>
  );
}

function ChangeLogIcon({ className }: { className?: string }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </svg>
  );
}

function GitHubIcon({ className }: { className?: string }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0 0 22 12.017C22 6.484 17.522 2 12 2z" />
    </svg>
  );
}
