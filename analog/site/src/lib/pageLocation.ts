import { withBase } from "./basePath.ts";

export type Locale = "en" | "zh";

const NAVIGATE_EVENT = "app:navigate";

export function subscribe(callback: () => void) {
  window.addEventListener("popstate", callback);
  window.addEventListener(NAVIGATE_EVENT, callback);
  return () => {
    window.removeEventListener("popstate", callback);
    window.removeEventListener(NAVIGATE_EVENT, callback);
  };
}

export function notifyNavigation() {
  window.dispatchEvent(new Event(NAVIGATE_EVENT));
}

export function queryLocale(search: string): Locale | null {
  const value = new URLSearchParams(search).get("lang");
  return value === "zh" || value === "en" ? value : null;
}

// Reading a shared URL must never change the recipient's saved preference.
export function currentLocale(): Locale {
  const explicit = typeof location !== "undefined" && queryLocale(location.search);
  if (explicit) return explicit;
  try {
    return localStorage.getItem("locale") === "zh" ? "zh" : "en";
  } catch {
    return "en";
  }
}

// Only page destinations go through this function. Assets and downloads keep withBase.
export function pageHref(path: string, locale: Locale): string {
  if (!path.startsWith("/") || path.startsWith("//")) return path;
  const url = new URL(withBase(path), "https://site.invalid");
  if (!queryLocale(url.search)) url.searchParams.set("lang", locale);
  return url.pathname + url.search + url.hash;
}

export function replacePageLocale(locale: Locale) {
  const url = new URL(location.href);
  url.searchParams.set("lang", locale);
  // Preserve catalog snapshots and detail navigation without adding a Back step.
  history.replaceState(history.state, "", url);
  notifyNavigation();
}

export function chooseLocale(locale: Locale) {
  try {
    localStorage.setItem("locale", locale);
  } catch {
    // The URL still works when storage is blocked.
  }
  replacePageLocale(locale);
}
