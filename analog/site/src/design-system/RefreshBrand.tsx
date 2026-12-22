import { useEffect, useRef, type ReactNode } from "react";

export default function RefreshBrand({ zh, className, children }: {
  zh: boolean;
  className: string;
  children: ReactNode;
}) {
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const navigation = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    if (navigation?.type !== "reload" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const page = document.querySelector("main")?.animate(
      [{ opacity: 0.45 }, { opacity: 1 }],
      { duration: 360, easing: "ease-out" },
    );
    const mark = button.current?.querySelector("svg, img")?.animate(
      [{ transform: "scale(.82)", opacity: 0.5 }, { transform: "scale(1.05)" }, { transform: "scale(1)", opacity: 1 }],
      { duration: 460, easing: "ease-out" },
    );
    return () => { page?.cancel(); mark?.cancel(); };
  }, []);

  const label = zh ? "刷新当前页面" : "Refresh current page";
  return (
    <button
      type="button"
      ref={button}
      className={`site-refresh ${className}`}
      onClick={() => window.location.reload()}
      aria-label={`Chip First Exam · ${label}`}
      title={label}
    >
      {children}
    </button>
  );
}
