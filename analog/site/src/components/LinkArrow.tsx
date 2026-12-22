import { benchmarkControls } from "../design-system/foundations";

export default function LinkArrow({ horizontal = false, navigation = false }: {
  horizontal?: boolean;
  navigation?: boolean;
}) {
  const size = horizontal ? 14 : navigation ? benchmarkControls.navigationArrow : benchmarkControls.buttonArrow;
  return (
    <span className={horizontal ? "link-arrow link-arrow-right" : "link-arrow"} aria-hidden="true">
      <svg
        width={size}
        height={size}
        viewBox={horizontal ? "0 0 16 16" : "0 0 24 24"}
        fill="none"
        stroke="currentColor"
        strokeWidth={horizontal ? 1.5 : navigation ? 2.1 : 2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d={horizontal ? "M2 8h12m-5-5 5 5-5 5" : "M5 19 19 5M6 5h13v13"} />
      </svg>
    </span>
  );
}
