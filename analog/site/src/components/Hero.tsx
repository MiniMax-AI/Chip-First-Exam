import { useEffect, useRef, useState } from "react";
import { LATEST_EDITION } from "../lib/editions";
import { useLocale } from "../lib/i18n";
import type { BenchmarkStats } from "../lib/types";

export default function Hero({
  stats,
  edition = LATEST_EDITION.id,
}: {
  stats?: BenchmarkStats;
  edition?: string;
}) {
  const { t } = useLocale();

  return (
    <section>
      <div className="mx-auto max-w-6xl px-5 pt-3 pb-3 sm:px-8 sm:pt-4 sm:pb-4">
        {/* The release belongs in the title, as it does on every other task list. The title
            takes the full width; only the subtitle shares its row with the stats. */}
        <h1 className="hero-title">{`${t.heroTitle} ${edition}`}</h1>
        <div className="mt-2.5 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end sm:gap-6 lg:gap-8">
        <div className="min-w-0">
          <p className="max-w-none text-[15px] leading-[1.55] text-muted sm:text-[16px] lg:whitespace-nowrap">
            {/* Below 860 px the full line would wrap beside the stats, so it says AMS. */}
            <span className="min-[860px]:hidden">{t.heroSubtitleShort}</span>
            <span className="hidden min-[860px]:inline">{t.heroSubtitle}</span>
          </p>
        </div>
        {/* Razavi-Bench's stats: label over value with hairlines on phones and wide screens;
            at half-screen widths the two rows stack beside the title so the chart keeps its screen. */}
        <dl
          className={`flex shrink-0 pb-0.5 sm:flex-col sm:gap-0.5 lg:flex-row lg:gap-0 ${stats ? "" : "invisible"}`}
          aria-hidden={stats ? undefined : true}
        >
          {[
            [t.testedTasks, stats?.tasks],
            [t.testedModels, stats?.models],
          ].map(([label, value]) => (
            <div
              key={String(label)}
              className="flex flex-col border-l border-line px-4 py-1 first:border-l-0 first:pl-0 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4 sm:py-0.5 sm:pr-0 sm:first:border-l sm:first:pl-4 lg:flex-col lg:items-start lg:gap-0 lg:py-1 lg:pr-4"
            >
              <dt className="text-[11px] uppercase tracking-[0.08em] text-faint">{label}</dt>
              <dd className="mt-0.5 text-[16px] font-semibold leading-tight tabular-nums text-ink sm:mt-0 lg:mt-0.5 lg:text-[18px]">
                {value ?? "\u2013"}
              </dd>
            </div>
          ))}
        </dl>
        </div>
      </div>
    </section>
  );
}

export function Waveform() {
  // Draw the trace each time it scrolls into view; below the chart it is often off
  // screen at load, where a one-shot animation would play unseen.
  const ref = useRef<SVGSVGElement>(null);
  const [drawn, setDrawn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!("IntersectionObserver" in window)) {
      setDrawn(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => setDrawn(entries.some((entry) => entry.isIntersecting)),
      { threshold: 0.6 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  // A settling step response — the signature curve of an amplifier under test.
  const path =
    "M0,90 L120,90 C170,90 180,18 230,14 C260,11.5 268,42 300,40 C330,38 336,24 370,25 " +
    "C404,26 410,33 450,32 L1440,30";
  return (
    <svg
      ref={ref}
      className="trace-glow pointer-events-none relative h-10 w-full sm:h-12"
      viewBox="0 0 1440 110"
      fill="none"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path
        className={drawn ? "trace-draw" : "trace-pending"}
        d={path}
        stroke="var(--color-accent)"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.9"
      />
      <path d={path} stroke="var(--color-accent)" strokeWidth="8" opacity="0.06" />
    </svg>
  );
}
