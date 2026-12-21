import { useEffect, useRef, useState } from "react";

/** ResizeObserver-backed element size for hand-rolled SVG charts. */
export function useChartSize<T extends HTMLElement>(initial = { w: 360, h: 380 }) {
  const ref = useRef<T>(null);
  const [size, setSize] = useState(initial);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width > 0 && height > 0) setSize({ w: width, h: height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return [ref, size] as const;
}
