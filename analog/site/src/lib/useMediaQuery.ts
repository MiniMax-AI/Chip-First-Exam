import { useEffect, useState } from "react";

/** Subscribe to a CSS media query. SSR-safe: starts false until mounted. */
export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(false);

  useEffect(() => {
    const mql = window.matchMedia(query);
    const onChange = () => setMatches(mql.matches);
    onChange();
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, [query]);

  return matches;
}

/** True below Tailwind's `sm` breakpoint (640px). */
export function useIsNarrow(): boolean {
  return useMediaQuery("(max-width: 639px)");
}
