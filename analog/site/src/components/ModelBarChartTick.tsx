export type ModelTickDatum = {
  id: string;
  model: string;
  effort: string | null;
  color: string;
  logo: string | null;
};

const MODEL_FONT_SIZE = 13;
const EFFORT_FONT_SIZE = 10;
const MODEL_CHAR_WIDTH = 7.8;
const EFFORT_CHAR_WIDTH = 6;
const EFFORT_GAP = 5;
const LOGO_SIZE = 14;
const LOGO_GAP = 5;

export default function ModelBarChartTick({
  x = 0,
  y = 0,
  payload,
  dataById,
  activeId,
  onActivate,
}: {
  x?: number | string;
  y?: number | string;
  payload?: { value?: string };
  dataById: Map<string, ModelTickDatum>;
  activeId: string | null;
  onActivate: (id: string) => void;
}) {
  const id = String(payload?.value ?? "");
  const datum = dataById.get(id);
  const dimmed = activeId != null && datum?.id !== activeId;
  const model = datum?.model ?? id;
  const effortWidth = datum?.effort
    ? EFFORT_GAP + (datum.effort.length + 2) * EFFORT_CHAR_WIDTH
    : 0;
  const textWidth = model.length * MODEL_CHAR_WIDTH + effortWidth;
  const logoWidth = datum?.logo ? LOGO_SIZE + LOGO_GAP : 0;
  const contentWidth = logoWidth + textWidth;

  return (
    <g
      transform={`translate(${x},${y})`}
      opacity={dimmed ? 0.18 : 1}
      className={datum ? "cursor-pointer" : undefined}
      onClick={(event) => {
        event.stopPropagation();
        if (datum) onActivate(datum.id);
      }}
    >
      <g transform="rotate(-38)">
        {datum?.logo && (
          <image
            href={datum.logo}
            x={-contentWidth}
            y={-4}
            width={LOGO_SIZE}
            height={LOGO_SIZE}
            aria-hidden="true"
          />
        )}
        <text
          x={-contentWidth + logoWidth}
          y={9}
          textAnchor="start"
          fill={datum?.color ?? "var(--color-muted)"}
          fontSize={MODEL_FONT_SIZE}
          fontFamily="var(--font-data)"
          fontWeight={700}
        >
          <tspan>{model}</tspan>
          {datum?.effort && (
            <tspan
              dx={EFFORT_GAP}
              fill="var(--color-faint)"
              fontSize={EFFORT_FONT_SIZE}
              fontWeight={500}
            >
              [{datum.effort}]
            </tspan>
          )}
        </text>
      </g>
    </g>
  );
}
