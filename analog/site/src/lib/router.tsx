import {
  useSyncExternalStore,
  type MouseEvent,
  type MouseEventHandler,
  type ReactNode,
} from "react";
import { stripBase, withBase } from "./basePath.ts";

const NAVIGATE_EVENT = "app:navigate";

function subscribe(callback: () => void) {
  window.addEventListener("popstate", callback);
  window.addEventListener(NAVIGATE_EVENT, callback);
  return () => {
    window.removeEventListener("popstate", callback);
    window.removeEventListener(NAVIGATE_EVENT, callback);
  };
}

export function usePath(): string {
  // Server snapshot: only "/" is prerendered.
  return useSyncExternalStore(
    subscribe,
    () => stripBase(window.location.pathname),
    () => "/",
  );
}

export function navigate(path: string, options?: { preserveScroll?: boolean }) {
  history.pushState(null, "", withBase(path));
  window.dispatchEvent(new Event(NAVIGATE_EVENT));
  if (!options?.preserveScroll) {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }
}

export function replace(path: string, options?: { preserveScroll?: boolean }) {
  history.replaceState(null, "", withBase(path));
  window.dispatchEvent(new Event(NAVIGATE_EVENT));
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
    <a href={withBase(href)} className={className} title={title} aria-current={current} onClick={onClick}>
      {children}
    </a>
  );
}
