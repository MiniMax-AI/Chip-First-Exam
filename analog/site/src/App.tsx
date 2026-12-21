import {
  type ComponentType,
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import Header from "./components/Header";
import Hero from "./components/Hero";
import LeaderboardTable from "./components/LeaderboardTable";
import Footer from "./components/Footer";
import { LocaleProvider, useLocale } from "./lib/i18n";
import { matchDesignSkillPath } from "./lib/designSkillRoutes";
import { replace, usePath } from "./lib/router";
import { matchModelPath } from "./lib/modelRoutes";
import { defaultVisibleIds } from "./lib/models";
import { legacyRedirect, matchTaskPath, TASKS_PATH } from "./lib/taskRoutes";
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
      <AppShell />
    </LocaleProvider>
  );
}

function AppShell() {
  const path = usePath();
  const canonicalRedirect = legacyRedirect(path);
  const taskRoute = matchTaskPath(path);
  const skillRoute = matchDesignSkillPath(path);
  const modelRoute = matchModelPath(path);
  const isExperimentSkill = !skillRoute && /^\/skills(?:\/|$)/.test(path);

  if (canonicalRedirect) return <CanonicalRedirect href={canonicalRedirect} />;

  const trialMatch = path.match(
    /^\/tasks\/([a-z0-9][a-z0-9-]*)\/runs\/([a-z0-9][a-z0-9-]*)\/(run-[1-9][0-9]*)\/?$/,
  );
  const isChangeLog = /^\/changelog\/?$/.test(path);

  return (
    <div className="min-h-screen">
      <Header
        tasksHref={TASKS_PATH}
        leaderboardUrl="/data/leaderboard.json"
        wide={Boolean(taskRoute && !taskRoute.taskId)}
      />
      <main>
        <Suspense fallback={null}>
        {isChangeLog ? (
          <ChangeLogPage />
        ) : skillRoute ? (
          <DesignSkillPage selected={skillRoute.version} />
        ) : isExperimentSkill ? (
          <ExperimentSkillPage path={path} />
        ) : modelRoute ? (
          <ModelDetailPage id={modelRoute.id} />
        ) : trialMatch ? (
          <TrialDetailPage
            taskId={trialMatch[1]}
            model={trialMatch[2]}
            run={trialMatch[3]}
          />
        ) : taskRoute?.taskId ? (
          <TaskDetailPage
            id={taskRoute.taskId}
            tasksPath={taskRoute.tasksPath}
          />
        ) : taskRoute ? (
          <TasksPage tasksPath={taskRoute.tasksPath} />
        ) : (
          <HomePage />
        )}
        </Suspense>
      </main>
      <Footer />
    </div>
  );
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

/** Mirrors the six equal-sized time-course cards and their fixed-width grid. */
function FiguresFallback() {
  return (
    <section aria-hidden="true">
      <div className="mb-3 h-7 w-56 animate-pulse bg-raised/40" />
      <div className="grid grid-cols-[repeat(auto-fill,minmax(0,20rem))] justify-center gap-4">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <article key={i} className="timecourse-card flex w-full min-w-0 flex-col border border-line bg-surface p-4">
            <div className="h-[4.25rem] shrink-0" />
            <div className="timecourse-plot animate-pulse bg-raised/40" />
            <div className="mt-2 h-[11rem]" />
          </article>
        ))}
      </div>
    </section>
  );
}

function CanonicalRedirect({ href }: { href: string }) {
  useEffect(() => replace(href), [href]);
  return null;
}

/**
 * Mounts children (triggering their lazy chunk download) only when the
 * placeholder scrolls near the viewport, keeping chart code off the
 * initial-load critical path.
 */
function LazySection({ children, fallback }: { children: ReactNode; fallback: ReactNode }) {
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

  return <div ref={ref}>{near ? children : fallback}</div>;
}

function HomePage() {
  const leaderboard = useJson<Leaderboard>("/data/leaderboard.json");
  const [activeId, setActiveId] = useState<string | null>(null);
  const [visibleIds, setVisibleIds] = useState<Set<string> | null>(null);
  const [hiddenVendors, setHiddenVendors] = useState<Set<string>>(() => new Set());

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
      <Hero stats={leaderboard.data?.stats} />

      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-5 pb-20 sm:gap-16 sm:px-8 sm:pb-24">
        {leaderboard.error ? (
          <DataError message={leaderboard.error} />
        ) : (
          <>
            <LazySection fallback={scatterFallback}>
              <Suspense fallback={scatterFallback}>
                <ScatterSection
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
              entries={leaderboard.data?.entries}
              visibleIds={visibleIds}
              onVisibleIdsChange={setVisibleIds}
              hiddenVendors={hiddenVendors}
              onHiddenVendorsChange={updateHiddenVendors}
              activeId={activeId}
              onActivate={toggleActive}
            />
            <LazySection fallback={<FiguresFallback />}>
              <Suspense fallback={<FiguresFallback />}>
                <V2ResultsFigures />
              </Suspense>
            </LazySection>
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
            <TaskExamplesSection />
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
