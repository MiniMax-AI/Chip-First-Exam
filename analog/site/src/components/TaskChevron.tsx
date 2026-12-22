export default function TaskChevron({ direction = "down" }: { direction?: "down" | "left" | "right" }) {
  const rotation = direction === "left" ? 90 : direction === "right" ? -90 : 0;
  return (
    <svg
      aria-hidden="true" width="16" height="16" viewBox="0 0 16 16"
      fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"
    >
      <path transform={`rotate(${rotation} 8 8)`} d="M4 6l4 4 4-4" />
    </svg>
  );
}
