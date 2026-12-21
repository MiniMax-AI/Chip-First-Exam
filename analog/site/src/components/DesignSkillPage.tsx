import { useMemo } from "react";
import DOMPurify from "dompurify";
import { marked, Renderer } from "marked";
import v1Source from "../../public/skills/design-analog-circuits/v1.md?raw";
import v2Source from "../../public/skills/design-analog-circuits/v2.md?raw";
import v3Source from "../../public/skills/design-analog-circuits/v3.md?raw";
import v4Source from "../../../skills/analog-circuit-knowledge/SKILL.md?raw";
import { withBase } from "../lib/basePath";
import { DESIGN_SKILL_ROOT, type DesignSkillVersion } from "../lib/designSkillRoutes";
import { resolveExperimentSkillLink } from "../lib/experimentSkillRoutes";
import { releaseTitle } from "../lib/releaseLabels";

const VERSIONS: Array<{
  id: DesignSkillVersion;
  label: string;
  summary: string;
  lines: number;
  words: number;
}> = [
  {
    id: "v1",
    label: "Version 1",
    summary: "Broad analog-design playbook",
    lines: 847,
    words: 5716,
  },
  {
    id: "v2",
    label: "Version 2",
    summary: "Compact measured-iteration loop",
    lines: 176,
    words: 1372,
  },
  {
    id: "v3",
    label: "Version 3",
    summary: "Task-adaptive decision policy",
    lines: 112,
    words: 1042,
  },
  {
    id: "v4",
    label: "Version 4",
    summary: "Circuit-specific knowledge from all 50 task instructions",
    lines: v4Source.trimEnd().split("\n").length,
    words: v4Source.trim().split(/\s+/).length,
  },
];

function renderMarkdown(source: string, version: DesignSkillVersion) {
  const renderer = new Renderer();
  if (version === "v4") {
    renderer.link = function (token) {
      return Renderer.prototype.link.call(this, {
        ...token,
        href: withBase(resolveExperimentSkillLink("analog-circuit-knowledge/SKILL.md", token.href)),
      });
    };
  }
  const withVisibleFrontmatter = source.replace(
    /^---\n([\s\S]*?)\n---\n/,
    (_match, frontmatter: string) => `\`\`\`yaml\n${frontmatter}\n\`\`\`\n`,
  );
  return DOMPurify.sanitize(marked.parse(withVisibleFrontmatter, { async: false, renderer }), {
    USE_PROFILES: { html: true },
    FORBID_TAGS: ["style"],
    FORBID_ATTR: ["style"],
  });
}

function SkillDocument({
  version,
  source,
  error,
  standalone,
}: {
  version: (typeof VERSIONS)[number];
  source: string | null;
  error: string | null;
  standalone: boolean;
}) {
  const html = useMemo(() => (source ? renderMarkdown(source, version.id) : ""), [source, version.id]);
  const rawHref = version.id === "v4"
    ? `data:text/markdown;charset=utf-8,${encodeURIComponent(source ?? "")}`
    : withBase(`${DESIGN_SKILL_ROOT}/${version.id}.md`);

  return (
    <article className="min-w-0 border border-line bg-surface">
      <header className="sticky top-12 z-10 border-b border-line bg-surface/95 px-4 py-3 backdrop-blur sm:px-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="font-data text-[11px] font-semibold uppercase tracking-[0.12em] text-accent">
              {version.label}
            </p>
            <h2 className="mt-1 text-lg font-semibold tracking-tight">{version.summary}</h2>
            <p className="mt-1 font-data text-[11px] tabular-nums text-faint">
              {version.lines} lines · {version.words.toLocaleString()} words
              {version.id === "v4" ? " in core · 53 references" : ""}
            </p>
          </div>
          <a
            href={rawHref}
            download={version.id === "v4" ? "analog-circuit-knowledge-SKILL.md" : undefined}
            target="_blank"
            rel="noreferrer"
            className="text-[12px] text-muted underline underline-offset-4 transition-colors hover:text-ink"
          >
            {version.id === "v4" ? "Download Markdown ↓" : "Raw Markdown ↗"}
          </a>
        </div>
      </header>
      {version.id === "v4" && <a href={withBase("/skills/analog-circuit-knowledge")} className="block border-b border-line px-5 py-3 text-sm text-accent underline underline-offset-4">Browse the topic index and all 53 reference documents →</a>}
      <div className={standalone ? "px-5 py-4 sm:px-8" : "h-[72vh] overflow-y-auto px-4 py-3"}>
        {error ? (
          <p className="text-sm text-rose">Could not load this version: {error}</p>
        ) : source ? (
          <div
            className="markdown text-[13px] leading-relaxed sm:text-[14px]"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        ) : (
          <div className="h-48 animate-pulse bg-raised/40" aria-label={`Loading ${version.label}`} />
        )}
      </div>
    </article>
  );
}

export default function DesignSkillPage({ selected }: { selected?: DesignSkillVersion }) {
  const content = {
    v1: { data: v1Source, error: null },
    v2: { data: v2Source, error: null },
    v3: { data: v3Source, error: null },
    v4: { data: v4Source, error: null },
  };
  const visible = selected ? VERSIONS.filter((version) => version.id === selected) : VERSIONS;

  return (
    <div className="mx-auto max-w-[96rem] px-4 pt-7 pb-20 sm:px-8 sm:pt-12 sm:pb-24">
      <a href={withBase("/skills")} className="mb-4 inline-block text-sm text-accent underline underline-offset-4">← All experiment Skills</a>
      <div className="flex flex-col gap-5 border-b border-line pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="font-data text-[11px] font-semibold uppercase tracking-[0.14em] text-accent">
            {releaseTitle()}
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-[-0.035em] sm:text-5xl">
            Analog Design Skill
          </h1>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-muted sm:text-base">
            Compare four Skill variants. V4 adds circuit-specific knowledge organized from all 50 task instructions; it is not a held-out trajectory-distillation study.
          </p>
        </div>
        <a
          href={withBase(DESIGN_SKILL_ROOT)}
          className="inline-flex min-h-10 w-fit items-center border border-line px-4 text-sm font-medium text-ink transition-colors hover:border-muted hover:bg-raised"
        >
          Compare all versions
        </a>
      </div>

      <nav className="my-5 grid gap-2 sm:grid-cols-2 xl:grid-cols-4" aria-label="Design Skill versions">
        {VERSIONS.map((version) => {
          const active = selected === version.id;
          return (
            <a
              key={version.id}
              href={withBase(`${DESIGN_SKILL_ROOT}/${version.id}`)}
              className={`border px-4 py-3 transition-colors ${
                active
                  ? "border-accent bg-accent/10 text-ink"
                  : "border-line bg-surface text-muted hover:border-muted hover:text-ink"
              }`}
            >
              <span className="font-data text-xs font-semibold uppercase tracking-[0.1em]">
                {version.label}
              </span>
              <span className="mt-1 block text-sm">{version.summary}</span>
            </a>
          );
        })}
      </nav>

      <div className={selected ? "mx-auto max-w-5xl" : "grid gap-4 lg:grid-cols-2 2xl:grid-cols-4"}>
        {visible.map((version) => (
          <SkillDocument
            key={version.id}
            version={version}
            source={content[version.id].data}
            error={content[version.id].error}
            standalone={Boolean(selected)}
          />
        ))}
      </div>
    </div>
  );
}
