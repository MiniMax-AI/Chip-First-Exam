import { benchmarkStyle } from "./design-system/foundations";
import DesignProvider from "./design-system/DesignProvider";
// Load responsive overrides after the shared controls, independent of lazy chunk order.
import "./components/scatter-toolbar.css";
import {
  type ComponentType,
  lazy,
  Suspense,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import Header from "./components/Header";
import Hero from "./components/Hero";
import LeaderboardTable from "./components/LeaderboardTable";
import Footer from "./components/Footer";
import {
  editionHomePath,
  editionTasksPath,
  getEdition,
  LATEST_EDITION,
  leaderboardDataUrl,
} from "./lib/editions";
import { LocaleProvider, useLocale } from "./lib/i18n";
import { matchDesignSkillPath } from "./lib/designSkillRoutes";
import { navigate, replace, usePath } from "./lib/router";
import { matchModelPath, modelPath } from "./lib/modelRoutes";
import { defaultVisibleIds } from "./lib/models";
import {
  legacyRedirect,
  matchEditionHomePath,
  matchTaskPath,
  matchTrialPath,
} from "./lib/taskRoutes";
import { useJson } from "./lib/useData";
import type { Leaderboard } from "./lib/types";

const CHUNK_RELOAD_KEY = "cfe:stale-chunk-reload-ts";

/** Reload at most once every 15s when a new deploy invalidates lazy chunk hashes in an open tab. */
export function reloadOnceOnStaleChunk(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const prev = Number(sessionStorage.getItem(CHUNK_RELOAD_KEY) ?? "0");
    const now = Date.now();
    if (Number.isFinite(prev) && now - prev < 15_000) return false;
    sessionStorage.setItem(CHUNK_RELOAD_KEY, String(now));
  } catch {
    // Ignore sessionStorage restrictions in private browsing.
  }
  window.location.reload();
  return true;
}

function lazyWithReload<T extends ComponentType<any>>(
  loader: () => Promise<{ default: T }>,
) {
  return lazy(() =>
    loader().catch((err) => {
      if (reloadOnceOnStaleChunk()) {
        return new Promise<{ default: T }>(() => {});
      }
      throw err;
    }),
  );
}

const ScatterSection = lazyWithReload(() => import("./components/ScatterSection"));
const UsageSection = lazyWithReload(() => import("./components/UsageSection"));
const V2ResultsFigures = lazyWithReload(() => import("./components/V2ResultsFigures"));
const DesignSkillPage = lazyWithReload(() => import("./components/DesignSkillPage"));
const ExperimentSkillPage = lazyWithReload(() => import("./components/ExperimentSkillPage"));
const TasksPage = lazyWithReload(() => import("./components/TasksPage"));
const TaskDetailPage = lazyWithReload(() => import("./components/TaskDetailPage"));
const TrialDetailPage = lazyWithReload(() => import("./components/TrialDetailPage"));
const TaskExamplesSection = lazyWithReload(() => import("./components/TaskExamplesSection"));
const ModelDetailPage = lazyWithReload(() => import("./components/ModelDetailPage"));
const ChangeLogPage = lazyWithReload(() => import("./components/ChangeLogPage"));

export default function App() {
  return (
    <LocaleProvider>
      <DesignProvider>
        <AppShell />
      </DesignProvider>
    </LocaleProvider>
  );
}

function AppShell() {
  const path = usePath();
  const canonicalRedirect = legacyRedirect(path);
  const taskRoute = matchTaskPath(path);
  const trialRoute = matchTrialPath(path);
  const skillRoute = matchDesignSkillPath(path);
  const modelRoute = matchModelPath(path);
  const homeRoute = matchEditionHomePath(path);
  const isExperimentSkill = !skillRoute && /^\/skills(?:\/|$)/.test(path);
  const isChangeLog = /^\/changelog\/?$/.test(path);
  const currentSection =
    homeRoute ? "overview" : isChangeLog ? "changelog" : taskRoute || trialRoute ? "tasks" : undefined;

  if (canonicalRedirect) return <CanonicalRedirect href={canonicalRedirect} />;

  const activeEdition =
    taskRoute?.edition ??
    trialRoute?.edition ??
    modelRoute?.edition ??
    homeRoute?.edition ??
    LATEST_EDITION.id;
  const pinned = Boolean(
    taskRoute?.pinned || trialRoute?.pinned || modelRoute?.pinned || homeRoute?.pinned,
  );

  function handleEditionChange(nextEdition: string) {
    if (nextEdition === activeEdition) return;
    if (taskRoute || trialRoute) {
      navigate(editionTasksPath(nextEdition));
    } else if (modelRoute) {
      navigate(modelPath(modelRoute.id, nextEdition));
    } else {
      navigate(editionHomePath(nextEdition));
    }
  }

  return (
    <div className="min-h-screen" style={benchmarkStyle}>
      <Header
        edition={activeEdition}
        onEditionChange={handleEditionChange}
        currentSection={currentSection}
        homeHref={editionHomePath(activeEdition, pinned)}
        tasksHref={editionTasksPath(activeEdition, pinned)}
        leaderboardUrl={leaderboardDataUrl(activeEdition)}
      />
      <Suspense fallback={<div className="min-h-screen" aria-hidden="true" />}>
        <SectionContent section={currentSection}>
          {isChangeLog ? (
            <ChangeLogPage />
          ) : skillRoute ? (
            <DesignSkillPage selected={skillRoute.version} />
          ) : isExperimentSkill ? (
            <ExperimentSkillPage path={path} />
          ) : modelRoute ? (
            <ModelDetailPage
              id={modelRoute.id}
              edition={modelRoute.edition}
              pinned={modelRoute.pinned}
            />
          ) : trialRoute ? (
            <TrialDetailPage
              taskId={trialRoute.taskId}
              model={trialRoute.model}
              run={trialRoute.run}
              edition={trialRoute.edition}
              pinned={trialRoute.pinned}
              tasksPath={trialRoute.tasksPath}
            />
          ) : taskRoute?.taskId ? (
            <TaskDetailPage
              id={taskRoute.taskId}
              edition={taskRoute.edition}
              pinned={taskRoute.pinned}
              tasksPath={taskRoute.tasksPath}
            />
          ) : taskRoute ? (
            <TasksPage
              edition={taskRoute.edition}
              tasksPath={taskRoute.tasksPath}
            />
          ) : (
            <HomePage key={activeEdition} edition={activeEdition} pinned={pinned} />
          )}
        </SectionContent>
      </Suspense>
      <Footer />
    </div>
  );
}

// Inside Suspense so a first visit waits for the lazy page before starting motion.
function SectionContent({ section, children }: { section?: string; children: ReactNode }) {
  const main = useRef<HTMLElement>(null);
  const previous = useRef(section);
  const fade = useRef<Animation | null>(null);

  useLayoutEffect(() => {
    const from = previous.current;
    if (from === section) return;
    previous.current = section;
    // Cancel on the next change, not when Suspense replays layout effects.
    fade.current?.cancel();

    const content = main.current;
    if (!content || !section || !from || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const timing = { duration: 280, easing: "cubic-bezier(.22, .75, .25, 1)" };
    fade.current = content.animate([{ opacity: 0.18 }, { opacity: 1 }], timing);
    // On Overview only lift the hero. The chart measures its document position on mount.
    content.firstElementChild?.animate([{ transform: "translateY(8px)" }, { transform: "none" }], timing);
  }, [section]);

  return <main ref={main}>{children}</main>;
}

function ChartFallback({
  chartClass,
  toolbar = false,
  framed = false,
}: {
  chartClass: string;
  toolbar?: boolean;
  framed?: boolean;
}) {
  return (
    <section aria-hidden="true">
      <div className="mb-1 h-7 w-56 animate-pulse bg-raised/40" />
      <div className="mb-3 mt-2 h-4 w-80 max-w-full animate-pulse bg-raised/40" />
      {toolbar && <div className="mb-2 h-[38px] border-b border-line" />}
      <div className={framed ? "scatter-frame pb-2 sm:pb-6" : undefined}>
        <div className={`animate-pulse bg-raised/40 ${chartClass}`} />
      </div>
    </section>
  );
}

/** Use the same grid as the loaded time-course figures. */
function FiguresFallback() {
  return (
    <section aria-hidden="true">
      <div className="mb-3 h-7 w-56 animate-pulse bg-raised/40" />
      <div className="timecourse-grid">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <article key={i} className="timecourse-card min-w-0 rounded-lg border border-line bg-surface p-4">
            <div className="h-[4.25rem]" />
            <div className="timecourse-body">
              <div className="timecourse-plot animate-pulse bg-raised/40" />
              <div className="mt-2 h-[11rem]" />
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function CanonicalRedirect({ href }: { href: string }) {
  useEffect(() => replace(href + location.search + location.hash), [href]);
  return null;
}

function LazySection({ id, children, fallback }: { id?: string; children: ReactNode; fallback: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    if (near) return;
    if (!("IntersectionObserver" in window)) {
      setNear(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setNear(true);
          io.disconnect();
        }
      },
      { rootMargin: "600px" },
    );
    io.observe(ref.current!);
    return () => io.disconnect();
  }, [near]);

  return <div id={id} ref={ref} className={id ? "scroll-mt-16" : undefined}>{near ? children : fallback}</div>;
}

function HomePage({ edition, pinned }: { edition: string; pinned: boolean }) {
  const editionConfig = getEdition(edition);
  const leaderboard = useJson<Leaderboard>(leaderboardDataUrl(edition));
  const [activeId, setActiveId] = useState<string | null>(null);
  const [visibleIds, setVisibleIds] = useState<Set<string> | null>(null);
  const [hiddenVendors, setHiddenVendors] = useState<Set<string>>(() => new Set());

  // Deep links may arrive before the client mounts or the leaderboard has rows.
  // Keep lazy targets on their wrappers so the jump also triggers their loading.
  useEffect(() => {
    const hash = location.hash;
    if (!leaderboard.data || !hash) return;
    let active = true;
    document.fonts.ready.then(() => {
      if (active && location.hash === hash && window.scrollY === 0) {
        document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: "instant" });
      }
    });
    return () => { active = false; };
  }, [leaderboard.data]);

  function toggleActive(id: string) {
    setActiveId((prev) => (prev === id ? null : id));
  }

  function updateVisibleIds(next: Set<string> | null) {
    setVisibleIds(next);
    if (activeId && next && !next.has(activeId)) {
      setActiveId(null);
    }
    if (leaderboard.data && hiddenVendors.size > 0) {
      const entries = leaderboard.data.entries;
      const effective = next ?? defaultVisibleIds(entries);
      const selectedEntries = entries.filter((e) => effective.has(e.id));
      if (
        selectedEntries.length > 0 &&
        selectedEntries.every((e) => hiddenVendors.has(e.vendor))
      ) {
        const unhidden = new Set(hiddenVendors);
        for (const e of selectedEntries) unhidden.delete(e.vendor);
        setHiddenVendors(unhidden);
      }
    }
  }

  function updateHiddenVendors(next: Set<string>) {
    setHiddenVendors(next);
    if (activeId) {
      const activeVendor = leaderboard.data?.entries.find((e) => e.id === activeId)?.vendor;
      if (activeVendor && next.has(activeVendor)) setActiveId(null);
    }
  }

  const scatterFallback = <ChartFallback toolbar framed chartClass="scatter-plot" />;
  const usageFallback = <ChartFallback toolbar chartClass="h-[620px]" />;

  return (
    <>
      <Hero stats={leaderboard.data?.stats} edition={edition} tasksHref={editionTasksPath(edition, pinned)} />

      <div className="site-wrap flex flex-col gap-8 pb-20 sm:gap-12 sm:pb-24">
        {leaderboard.error ? (
          <DataError message={leaderboard.error} />
        ) : (
          <>
            <LazySection id="chart" fallback={scatterFallback}>
              <Suspense fallback={scatterFallback}>
                <ScatterSection
                  edition={edition}
                  pinned={pinned}
                  entries={leaderboard.data?.entries}
                  visibleIds={visibleIds}
                  onVisibleIdsChange={updateVisibleIds}
                  hiddenVendors={hiddenVendors}
                  onHiddenVendorsChange={updateHiddenVendors}
                  activeId={activeId}
                  onActivate={toggleActive}
                  onClear={() => setActiveId(null)}
                />
              </Suspense>
            </LazySection>
            <LeaderboardTable
              edition={edition}
              pinned={pinned}
              entries={leaderboard.data?.entries}
              visibleIds={visibleIds}
              onVisibleIdsChange={setVisibleIds}
              hiddenVendors={hiddenVendors}
              onHiddenVendorsChange={updateHiddenVendors}
              activeId={activeId}
              onActivate={toggleActive}
            />
            {editionConfig.hasFigures && (
              <LazySection id="v2-timecourse-results" fallback={<FiguresFallback />}>
                <Suspense fallback={<FiguresFallback />}>
                  <V2ResultsFigures edition={edition} />
                </Suspense>
              </LazySection>
            )}
            <LazySection fallback={usageFallback}>
              <Suspense fallback={usageFallback}>
                <UsageSection
                  entries={leaderboard.data?.entries}
                  visibleIds={visibleIds}
                  onVisibleIdsChange={updateVisibleIds}
                  activeId={activeId}
                  onActivate={toggleActive}
                  onClear={() => setActiveId(null)}
                />
              </Suspense>
            </LazySection>
          </>
        )}
        <LazySection fallback={null}>
          <Suspense fallback={null}>
            <TaskExamplesSection edition={edition} pinned={pinned} />
          </Suspense>
        </LazySection>
      </div>
    </>
  );
}

function DataError({ message }: { message: string }) {
  const { t } = useLocale();
  return (
    <div className="border border-rose/30 bg-surface px-5 py-4">
      <p className="font-data text-sm text-rose">{t.loadError}</p>
      <p className="mt-2 text-sm text-muted">{message}</p>
    </div>
  );
}
