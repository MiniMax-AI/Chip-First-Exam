import { useLayoutEffect, useRef, type HTMLAttributes } from "react";

// Keep native buttons and their keyboard behavior. Only the background moves.
export default function SegmentTrack({ className = "", ...props }: HTMLAttributes<HTMLDivElement>) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const track = ref.current!;
    const selected = track.querySelector<HTMLButtonElement>('button[aria-pressed="true"]');
    if (!selected) return;

    const align = () => {
      track.style.setProperty("--segment-x", `${selected.offsetLeft}px`);
      track.style.setProperty("--segment-width", `${selected.offsetWidth}px`);
      track.dataset.aligned = "true";
    };

    align();
    // Labels, counts and fonts can change the starting position as well as the width.
    const observer = new ResizeObserver(align);
    track.querySelectorAll("button").forEach((button) => observer.observe(button));
    return () => observer.disconnect();
  }, [props.children]);

  return <div ref={ref} className={`cfe-segments ${className}`} {...props} />;
}
