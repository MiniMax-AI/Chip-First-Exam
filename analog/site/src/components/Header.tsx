import Drawer from "antd/es/drawer";
import MenuOutlined from "@ant-design/icons/es/icons/MenuOutlined";
import GithubOutlined from "@ant-design/icons/es/icons/GithubOutlined";
import { useEffect, useId, useRef, useState } from "react";
import { EDITIONS, LATEST_EDITION, leaderboardDataUrl } from "../lib/editions";
import { useLocale } from "../lib/i18n";
import { SITE_NAME, TRACK_NAME } from "../lib/releaseLabels";
import { Link } from "../lib/router";
import { TASKS_PATH } from "../lib/taskRoutes";
import type { Leaderboard } from "../lib/types";
import { useJson } from "../lib/useData";
import RefreshBrand from "../design-system/RefreshBrand";
import LanguageSwitch from "./LanguageSwitch";
import LinkArrow from "./LinkArrow";

export default function Header({
  edition = LATEST_EDITION.id,
  onEditionChange,
  currentSection,
  homeHref = "/",
  tasksHref = TASKS_PATH,
  leaderboardUrl = leaderboardDataUrl(edition),
}: {
  edition?: string;
  onEditionChange?: (nextEdition: string) => void;
  currentSection?: "overview" | "tasks" | "changelog";
  homeHref?: string;
  tasksHref?: string;
  leaderboardUrl?: string | null;
}) {
  const { t, locale } = useLocale();
  const taskCount = useJson<Leaderboard>(leaderboardUrl).data?.stats.tasks;

  const [menuOpen, setMenuOpen] = useState(false);
  function closeMenu() { setMenuOpen(false); }
  const menuLabel = locale === "zh" ? "导航菜单" : "Navigation";

  useEffect(() => {
    if (!menuOpen) return;
    const desktop = window.matchMedia("(min-width: 768px)");
    desktop.addEventListener("change", closeMenu);
    window.addEventListener("popstate", closeMenu);
    return () => {
      desktop.removeEventListener("change", closeMenu);
      window.removeEventListener("popstate", closeMenu);
    };
  }, [menuOpen]);

  const pages = (
    <>
      <Link
        href={homeHref}
        aria-current={currentSection === "overview" ? "page" : undefined}
        className="site-nav-link"
        onClick={closeMenu}
      >
        <span className="site-overview">{t.navOverview}</span>
      </Link>
      <Link
        href={tasksHref}
        aria-current={currentSection === "tasks" ? "location" : undefined}
        className="site-nav-link gap-1"
        onClick={closeMenu}
      >
        <span className="site-tasks">{t.navTasks}</span>
        <b className="site-task-count">{taskCount}</b>
      </Link>
      <Link
        href="/changelog"
        aria-current={currentSection === "changelog" ? "page" : undefined}
        className="site-nav-link"
        onClick={closeMenu}
      >
        <span className="site-changelog">{t.navChangelog}</span>
      </Link>
    </>
  );
  const resources = (
    <>
      <a href="https://arxiv.org/abs/2609.33356" target="_blank" rel="noreferrer" onClick={closeMenu}>
        {t.navArxiv} <LinkArrow navigation />
      </a>
      <a
        href="https://github.com/MiniMax-AI/Chip-First-Exam"
        target="_blank"
        rel="noreferrer"
        aria-label="GitHub"
        onClick={closeMenu}
      >
        <GithubOutlined aria-hidden="true" className="text-[16px]" />
        <span className="inline-flex items-center gap-1 min-[768px]:max-[840px]:hidden">
          {t.navGitHub} <LinkArrow navigation />
        </span>
      </a>
    </>
  );

  return (
    <header className="sticky top-0 z-50 h-[var(--header-height)] border-b border-line-soft bg-surface/95 backdrop-blur-md">
      <div className="site-wrap flex h-full items-center">
        <div className="relative flex shrink-0 items-center gap-1.5">
          <RefreshBrand zh={locale === "zh"} className="flex items-center gap-1 min-[370px]:gap-2">
            <svg width="26" height="26" viewBox="0 0 32 32" aria-hidden="true" className="max-md:size-6">
              <rect width="32" height="32" rx="7" fill="#0a0d13" />
              <path
                d="M4 16h5l3-8 4 16 3-8h9"
                fill="none"
                stroke="#41e3a5"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span className="site-wordmark text-[13px] min-[350px]:text-[14px] leading-tight font-semibold tracking-[-0.035em] whitespace-nowrap min-[375px]:text-[15px] md:text-[17px]">
              {SITE_NAME}
            </span>
          </RefreshBrand>
          <EditionControl edition={edition} onEditionChange={onEditionChange} />
        </div>
        <nav className="site-pages ml-6 hidden h-full items-center gap-4 text-[13px] md:flex lg:ml-12 lg:gap-6">
          {pages}
        </nav>
        <div className="ml-auto flex shrink-0 items-center gap-2 text-[13px] font-[550] text-ink md:gap-4 lg:gap-5">
          <div className="site-resources hidden items-center gap-4 md:flex lg:gap-5">{resources}</div>
          <LanguageSwitch />
          <button
            type="button"
            aria-label={menuLabel}
            aria-expanded={menuOpen}
            aria-haspopup="dialog"
            className="site-menu-trigger relative flex cursor-pointer items-center justify-center text-[15px] hover:bg-bg active:bg-raised md:hidden"
            onClick={() => setMenuOpen(true)}
          >
            <MenuOutlined />
          </button>
          <Drawer
            title={menuLabel}
            open={menuOpen}
            onClose={closeMenu}
            size="min(272px, 82vw)"
            closable={{ placement: "end" }}
            destroyOnHidden
            styles={{
              header: { padding: "8px 12px 8px 22px" },
              title: { fontSize: 14, lineHeight: "20px" },
              close: { width: 32, height: 32, fontSize: 14 },
              body: { padding: 12 },
            }}
          >
            <nav className="site-menu" aria-label={menuLabel}>
              {pages}
              <div className="site-resources">{resources}</div>
            </nav>
          </Drawer>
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
      <span className="site-edition w-fit font-data text-[10px] leading-tight whitespace-nowrap md:text-[11px]">
        {TRACK_NAME}<span className="max-[360px]:hidden"> · </span>
        <span className="max-[360px]:block">{edition}</span>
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
        className="cfe-action cfe-edition site-edition"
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
          className="absolute top-full left-0 mt-1.5 grid w-36 gap-0.5 rounded-lg border border-line bg-surface p-1.5 shadow-[0_6px_24px_rgb(23_33_46/0.12)]"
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
                className="cfe-list-action flex w-full items-center justify-between px-2"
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
