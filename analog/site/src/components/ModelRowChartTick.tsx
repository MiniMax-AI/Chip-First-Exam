import type { ModelTickDatum } from "./ModelBarChartTick";

export default function ModelRowChartTick({
  y = 0,
  payload,
  dataById,
  activeId,
  onActivate,
}: {
  y?: number | string;
  payload?: { value?: string };
  dataById: Map<string, ModelTickDatum>;
  activeId: string | null;
  onActivate: (id: string) => void;
}) {
  const id = String(payload?.value ?? "");
  const datum = dataById.get(id);
  const dimmed = activeId != null && datum?.id !== activeId;
  const logoOffset = datum?.logo ? 19 : 0;

  return (
    <g
      transform={`translate(0,${Number(y) - 15})`}
      opacity={dimmed ? 0.18 : 1}
      className={datum ? "cursor-pointer" : undefined}
      onClick={(event) => {
        event.stopPropagation();
        if (datum) onActivate(datum.id);
      }}
    >
      {datum?.logo && (
        <image href={datum.logo} x={2} y={-11} width={14} height={14} aria-hidden="true" />
      )}
      <text
        x={2 + logoOffset}
        y={0}
        textAnchor="start"
        fill={datum?.color ?? "var(--color-muted)"}
        fontSize={13}
        fontFamily="var(--font-data)"
        fontWeight={700}
      >
        <tspan>{datum?.model ?? id}</tspan>
        {datum?.effort && (
          <tspan dx={5} fill="var(--color-faint)" fontSize={10} fontWeight={500}>
            [{datum.effort}]
          </tspan>
        )}
      </text>
    </g>
  );
}
