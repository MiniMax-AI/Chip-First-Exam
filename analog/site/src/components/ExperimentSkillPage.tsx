import { useMemo } from "react";
import DOMPurify from "dompurify";
import { marked, Renderer } from "marked";
import { usePageHref } from "../lib/router";
import { experimentSkillSources, skillDocumentTitle } from "../lib/experimentSkillContent";
import {
  EXPERIMENT_SKILLS,
  experimentSkillDocumentHref,
  experimentSkillDocumentKey,
  matchExperimentSkillPath,
  resolveExperimentSkillLink,
} from "../lib/experimentSkillRoutes";

function SkillText({ documentKey, source }: { documentKey: string; source: string }) {
  const hrefFor = usePageHref();
  const html = useMemo(() => {
    const renderer = new Renderer();
    renderer.link = function (token) {
      return Renderer.prototype.link.call(this, {
        ...token, href: hrefFor(resolveExperimentSkillLink(documentKey, token.href)),
      });
    };
    const visibleFrontmatter = source.replace(
      /^---\n([\s\S]*?)\n---\n/,
      (_match, frontmatter: string) => `\`\`\`yaml\n${frontmatter}\n\`\`\`\n`,
    );
    return DOMPurify.sanitize(marked.parse(visibleFrontmatter, { async: false, renderer }), {
      USE_PROFILES: { html: true }, FORBID_TAGS: ["style"], FORBID_ATTR: ["style"],
    });
  }, [documentKey, source, hrefFor]);
  return <div className="markdown text-base leading-relaxed" data-skill-document={documentKey} dangerouslySetInnerHTML={{ __html: html }} />;
}

export default function ExperimentSkillPage({ path }: { path: string }) {
  const hrefFor = usePageHref();
  const route = matchExperimentSkillPath(path);
  const documentKey = route ? experimentSkillDocumentKey(route) : null;
  const source = documentKey ? experimentSkillSources[documentKey] : null;
  const selected = EXPERIMENT_SKILLS.find((skill) => skill.id === route?.id);
  const references = Object.entries(experimentSkillSources)
    .filter(([key]) => key.startsWith(`${route?.id}/references/`))
    .map(([key, content]) => ({ key, title: skillDocumentTitle(content) }))
    .sort((a, b) => a.title.localeCompare(b.title));
  const missing = !route || Boolean(documentKey && !source);

  return (
    <div className="mx-auto max-w-7xl px-4 pt-7 pb-20 sm:px-8 sm:pt-12">
      <header className="border-b border-line pb-6">
        <a href={hrefFor("/#v2-timecourse-results")} className="cfe-action">← Performance Factors</a>
        <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-5xl">
          {missing ? "Skill document not found" : source ? (route?.topology ? `${route.topology} · structural blueprint` : skillDocumentTitle(source)) : "Experiment Skills"}
        </h1>
        <p className="mt-3 max-w-4xl text-base leading-7 text-muted">
          {missing ? "Choose a Skill below to read its full text."
            : selected?.summary ?? "Read the eight original paper Skills and their references. Skills 1–3 use a held-out 20-task test; Skills 4–8 use the full 50-task suite."}
        </p>
        <nav className="mt-4 flex flex-wrap gap-2" aria-label="Skill collections">
          <a href={hrefFor("/skills")} className="cfe-action">All experiment Skills</a>
          <a href={hrefFor("/skills/design-analog-circuits")} className="cfe-action">Compare website Design V1–V4 (paper Skills 4–7)</a>
          {documentKey && source && <a href={`data:text/markdown;charset=utf-8,${encodeURIComponent(source)}`} download={documentKey.replaceAll("/", "-")} className="cfe-action">Download Markdown ↓</a>}
        </nav>
      </header>

      <nav className="my-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-label="Experiment Skill packages">
        {EXPERIMENT_SKILLS.map((skill) => (
          <a key={skill.id} href={hrefFor(`/skills/${skill.id}`)} aria-current={route?.id === skill.id ? "page" : undefined}
            className="cfe-selector min-w-0 p-4">
            <span className="text-base font-semibold">{skill.title}</span>
            <span className="mt-2 block text-sm leading-6 text-muted">{skill.summary}</span>
          </a>
        ))}
      </nav>

      {references.length > 0 && <details key={route?.id} className="mb-6 rounded-lg border border-line bg-surface p-3">
        <summary className="cfe-list-action px-2 py-1.5">Browse all {references.length} reference documents</summary>
        <nav className="mt-4 grid max-h-96 gap-2 overflow-y-auto sm:grid-cols-2" aria-label="Circuit knowledge references">
          {references.map((reference) => <a key={reference.key} href={hrefFor(experimentSkillDocumentHref(reference.key))} aria-current={reference.key === documentKey ? "page" : undefined} className="cfe-list-action block px-2 py-1.5">{reference.title}</a>)}
        </nav>
      </details>}

      {(route?.reference || route?.topology) && <a href={hrefFor(`/skills/${route.id}`)} className="cfe-action mb-4">← {selected?.title}</a>}
      {documentKey && source && <article className="min-w-0 border border-line bg-surface px-5 py-6 sm:px-8 sm:py-8">
        {route?.topology
          ? <pre className="overflow-x-auto whitespace-pre font-mono text-sm leading-6" data-skill-document={documentKey}>{source}</pre>
          : <SkillText documentKey={documentKey} source={source} />}
      </article>}
      {!documentKey && !missing && <p className="text-base leading-7 text-muted">Select a package to read its complete text. Each experiment used one Skill package at a time; the eight were not combined.</p>}
    </div>
  );
}
