import FileTextOutlined from "@ant-design/icons/es/icons/FileTextOutlined";
import GithubOutlined from "@ant-design/icons/es/icons/GithubOutlined";
import Button from "antd/es/button";
import { useEffect, useRef, useState } from "react";
import { LATEST_EDITION } from "../lib/editions";
import { useLocale } from "../lib/i18n";
import { Link } from "../lib/router";
import type { BenchmarkStats } from "../lib/types";
import LinkArrow from "./LinkArrow";

export default function Hero({
  stats,
  tasksHref,
  edition = LATEST_EDITION.id,
}: {
  stats?: BenchmarkStats;
  tasksHref: string;
  edition?: string;
}) {
  const { t } = useLocale();

  return (
    <section className="site-wrap home-hero mb-6 pt-6 sm:mb-8 sm:pt-8">
      <div className="grid items-center gap-y-4 sm:gap-y-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-x-6">
        <div className="min-w-0 sm:max-lg:col-span-2">
          <h1 className="font-display text-[clamp(1.125rem,5.95vw,3.125rem)] leading-[1.18] font-medium tracking-[-0.05em] text-ink lg:text-[clamp(2.5rem,4vw,3.125rem)]">
            {t.heroTitle} {edition}
          </h1>
          <p className="mt-3 text-[14px] leading-relaxed text-balance text-muted sm:text-[15px]">
            <span className="min-[860px]:hidden">{t.heroSubtitleShort}</span>
            <span className="hidden min-[860px]:inline">{t.heroSubtitle}</span>
          </p>
        </div>
        <div
          className={`flex items-center divide-x divide-line sm:col-start-2 sm:row-start-2 lg:row-start-1 ${stats ? "" : "invisible"}`}
          aria-hidden={stats ? undefined : true}
        >
          <a className="hero-stat" href="#leaderboard">
            <Stat value={stats?.models} label={t.testedModels} />
          </a>
          <Link className="hero-stat" href={tasksHref}>
            <Stat value={stats?.tasks} label={t.testedTasks} />
          </Link>
          <div className="hero-stat">
            <Stat value={stats?.rollouts} label={t.testedRuns} />
          </div>
        </div>
        <div className="flex gap-2 sm:col-start-1 sm:row-start-2 sm:gap-3">
          <Button
            type="primary"
            size="large"
            href="https://arxiv.org/abs/2609.33356"
            target="_blank"
            rel="noreferrer"
            icon={<FileTextOutlined aria-hidden="true" className="text-base" />}
            className="max-sm:px-3! max-[365px]:px-2!"
          >
            {t.heroReadPaper}
            <LinkArrow />
          </Button>
          <Button
            color="default"
            variant="filled"
            size="large"
            href="https://github.com/MiniMax-AI/Chip-First-Exam"
            target="_blank"
            rel="noreferrer"
            icon={<GithubOutlined aria-hidden="true" className="text-base" />}
            className="max-sm:px-3! max-[365px]:px-2!"
          >
            GitHub
            <LinkArrow />
          </Button>
        </div>
      </div>
    </section>
  );
}

function Stat({ value, label }: { value?: number; label: string }) {
  return (
    <>
      <span className="hero-stat-label text-[12px] font-medium text-muted sm:text-[13px]">{label}</span>
      <span className="hero-stat-value text-base leading-tight font-semibold tracking-tight text-ink tabular-nums min-[375px]:text-lg sm:text-xl lg:text-[32px] lg:tracking-[-0.04em]">
        {value?.toLocaleString("en-US") ?? "–"}
      </span>
    </>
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
