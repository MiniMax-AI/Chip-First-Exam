export const EXPERIMENT_SKILLS = [
  {
    id: "analog-circuit-design-handbook",
    title: "Skill 1 · General Handbook",
    summary: "Broad analog-design and verification guidance learned from first-30 task trajectories; evaluated on the held-out 20 tasks.",
  },
  {
    id: "analog-circuit-compact-workflow",
    title: "Skill 2 · Compact Workflow",
    summary: "A concise measured-iteration loop learned from the same first-30 trajectories; evaluated on the same held-out 20 tasks.",
  },
  {
    id: "analog-circuit-failure-tree",
    title: "Skill 3 · Decision Tree",
    summary: "Failure diagnosis and next-action guidance learned from first-30 trajectories; evaluated on the held-out 20 tasks.",
  },
  {
    id: "design-analog-circuits-v1",
    title: "Skill 4 · Design V1",
    summary: "The original broad analog-design playbook, evaluated on all 50 tasks.",
  },
  {
    id: "design-analog-circuits-v2",
    title: "Skill 5 · Design V2",
    summary: "The original compact measured-iteration playbook, evaluated on all 50 tasks.",
  },
  {
    id: "design-analog-circuits-v3",
    title: "Skill 6 · Design V3",
    summary: "The original task-adaptive decision policy, evaluated on all 50 tasks.",
  },
  {
    id: "analog-circuit-knowledge",
    title: "Skill 7 · Circuit-Specific Knowledge",
    summary: "Circuit-topic guidance organized from all 50 task instructions, with 50 topic guides and two cross-cutting guides; evaluated on all 50 tasks.",
  },
  {
    id: "analog-circuit-reference-topologies",
    title: "Skill 8 · Reference Topologies",
    summary: "Task-matched, non-runnable structural blueprints with numerical values removed; an explicit reference-topology ablation, not an ordinary benchmark aid.",
  },
] as const;

export type ExperimentSkillId = (typeof EXPERIMENT_SKILLS)[number]["id"];
export type ExperimentSkillRoute = { id?: ExperimentSkillId; reference?: string; topology?: string };

export function matchExperimentSkillPath(path: string): ExperimentSkillRoute | null {
  if (/^\/skills\/?$/.test(path)) return {};
  const match = path.match(/^\/skills\/([a-z0-9-]+)(?:\/(references|topologies)\/([a-z0-9-]+)(?:\/topology\.spi\.txt)?)?\/?$/);
  const skill = EXPERIMENT_SKILLS.find((candidate) => candidate.id === match?.[1]);
  if (!skill) return null;
  if (match?.[2] === "references" && (!["analog-circuit-knowledge", "analog-circuit-reference-topologies"].includes(skill.id) || path.includes("/topology.spi.txt"))) return null;
  if (match?.[2] === "topologies" && (skill.id !== "analog-circuit-reference-topologies" || !path.replace(/\/$/, "").endsWith("/topology.spi.txt"))) return null;
  return {
    id: skill.id,
    reference: match?.[2] === "references" ? match[3] : undefined,
    topology: match?.[2] === "topologies" ? match[3] : undefined,
  };
}

export function experimentSkillDocumentKey(route: ExperimentSkillRoute): string | null {
  if (!route.id) return null;
  if (route.topology) return `${route.id}/topologies/${route.topology}/topology.spi.txt`;
  return route.reference
    ? `${route.id}/references/${route.reference}.md`
    : `${route.id}/SKILL.md`;
}

export function experimentSkillDocumentHref(key: string): string {
  return `/skills/${key.replace(/\/SKILL\.md$/, "").replace(/\.md$/, "")}`;
}

export function resolveExperimentSkillLink(documentKey: string, href: string): string {
  if (/^(?:[a-z][a-z0-9+.-]*:|\/|#)/i.test(href)) return href;
  const url = new URL(href, `https://skill.invalid/skills/${documentKey}`);
  const key = url.pathname.slice("/skills/".length);
  const route = experimentSkillDocumentHref(key);
  return url.pathname.startsWith("/skills/") && matchExperimentSkillPath(route)
    ? `${route}${url.hash}`
    : href;
}
