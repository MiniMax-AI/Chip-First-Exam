export type DesignSkillVersion = "v1" | "v2" | "v3" | "v4";

export const DESIGN_SKILL_ROOT = "/skills/design-analog-circuits";

export function matchDesignSkillPath(path: string): { version?: DesignSkillVersion } | null {
  const match = path.match(/^\/skills\/design-analog-circuits(?:\/(v[1234]))?\/?$/);
  if (!match) return null;
  return { version: match[1] as DesignSkillVersion | undefined };
}
