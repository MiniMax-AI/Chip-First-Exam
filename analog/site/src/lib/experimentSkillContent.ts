// Bundle the canonical experiment inputs: no network fetch or duplicated text.
const modules = import.meta.glob<string>([
  "../../../skills/*/SKILL.md",
  "../../../skills/*/references/*.md",
  "../../../skills/*/topologies/*/topology.spi.txt",
], { query: "?raw", import: "default", eager: true });

export const experimentSkillSources = Object.fromEntries(
  Object.entries(modules).map(([path, source]) => [
    path.replace("../../../skills/", ""), source,
  ]),
);

export function skillDocumentTitle(source: string): string {
  return source.match(/^# (.+)$/m)?.[1] ?? "Skill reference";
}
