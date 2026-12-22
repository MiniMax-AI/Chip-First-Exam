import {
  useCallback,
  useSyncExternalStore,
  type MouseEvent,
  type MouseEventHandler,
  type ReactNode,
} from "react";
import { stripBase } from "./basePath.ts";
import { useLocale } from "./i18n";
import { currentLocale, notifyNavigation, pageHref, subscribe } from "./pageLocation";

// Used for native page links, including links inside rendered Markdown.
export function usePageHref() {
  const { locale } = useLocale();
  return useCallback((path: string) => pageHref(path, locale), [locale]);
}

export function usePath(): string {
  // Server snapshot: only "/" is prerendered.
  return useSyncExternalStore(
    subscribe,
    () => stripBase(window.location.pathname),
    () => "/",
  );
}

type NavigationOptions = { preserveScroll?: boolean; state?: unknown };

export function navigate(path: string, options?: NavigationOptions) {
  history.pushState(options?.state ?? null, "", pageHref(path, currentLocale()));
  notifyNavigation();
  if (!options?.preserveScroll) {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }
}

export function replace(path: string, options?: NavigationOptions) {
  history.replaceState(options?.state ?? null, "", pageHref(path, currentLocale()));
  notifyNavigation();
  if (!options?.preserveScroll) {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }
}

export function Link({
  href,
  className,
  title,
  "aria-current": current,
  preserveScroll,
  onClick: onClickProp,
  children,
}: {
  href: string;
  className?: string;
  title?: string;
  "aria-current"?: "page" | "location";
  preserveScroll?: boolean;
  onClick?: MouseEventHandler<HTMLAnchorElement>;
  children: ReactNode;
}) {
  const hrefFor = usePageHref();
  function onClick(event: MouseEvent<HTMLAnchorElement>) {
    onClickProp?.(event);
    if (event.defaultPrevented) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
      return;
    }
    event.preventDefault();
    navigate(href, preserveScroll ? { preserveScroll: true } : undefined);
  }
  return (
    <a href={hrefFor(href)} className={className} title={title} aria-current={current} onClick={onClick}>
      {children}
    </a>
  );
}
