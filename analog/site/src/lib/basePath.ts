/**
 * Base path helper so the static build runs identically at a root domain
 * (https://chipfirstexam.ai/, BASE_URL = "/") and under a GitHub Pages project
 * subpath (https://minimax-ai.github.io/Chip-First-Exam/, BASE_URL = "/Chip-First-Exam/").
 */
const RAW_BASE =
  (typeof import.meta !== "undefined" &&
    (import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL) ||
  "/";

/** Normalized prefix without trailing slash ("" for root, "/Chip-First-Exam" for subpath). */
export const BASE_PREFIX = RAW_BASE === "/" ? "" : RAW_BASE.replace(/\/+$/, "");

export function withBase(path: string): string {
  if (!BASE_PREFIX || !path.startsWith("/")) return path;
  if (path === "/") return `${BASE_PREFIX}/`;
  if (path === BASE_PREFIX || path.startsWith(`${BASE_PREFIX}/`)) return path;
  return `${BASE_PREFIX}${path}`;
}

export function stripBase(pathname: string): string {
  if (!BASE_PREFIX) return pathname || "/";
  if (pathname === BASE_PREFIX || pathname === `${BASE_PREFIX}/`) return "/";
  if (pathname.startsWith(`${BASE_PREFIX}/`)) {
    return pathname.slice(BASE_PREFIX.length) || "/";
  }
  return pathname || "/";
}
