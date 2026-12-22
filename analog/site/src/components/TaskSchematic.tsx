import { cloneElement, useEffect, useState } from "react";
import AntImage from "antd/es/image";
import ExpandOutlined from "@ant-design/icons/es/icons/ExpandOutlined";
import LinkArrow from "./LinkArrow";
import { LATEST_EDITION, schematicAssetUrl } from "../lib/editions";
import { useLocale } from "../lib/i18n";

/** V2 tasks whose reference schematic has been withdrawn from public display. */
export const WITHDRAWN_V2_SCHEMATICS = new Set<string>([
  "sky130-fct-residue-amplifier-900msps",
]);

/**
 * The reference circuit drawn as a schematic, a self-contained SVG under
 * public/schematics/<edition>/<task id>.svg. Tasks without one show nothing.
 *
 * The SVG embeds its fonts. An <img> that paints before they are decoded
 * keeps that first raster, with no text, so the figure is decoded off-screen
 * first and shown once its fonts have had a moment to load.
 */
export default function TaskSchematic({
  id,
  title,
  edition = LATEST_EDITION.id,
}: {
  id: string;
  title: string;
  edition?: string;
}) {
  const { t } = useLocale();
  const [expanded, setExpanded] = useState(false);
  const withdrawn = WITHDRAWN_V2_SCHEMATICS.has(id);
  const src = schematicAssetUrl(id, edition);
  const [state, setState] = useState<"loading" | "ready" | "missing">(
    withdrawn ? "missing" : "loading",
  );

  useEffect(() => {
    if (withdrawn) {
      setState("missing");
      return;
    }
    let cancelled = false;
    setState("loading");
    const probe = new Image();
    probe.src = src;
    probe
      .decode()
      .then(() => new Promise((resolve) => setTimeout(resolve, 250)))
      .then(() => !cancelled && setState("ready"))
      .catch(() => !cancelled && setState("missing"));
    return () => {
      cancelled = true;
    };
  }, [src, withdrawn]);

  if (withdrawn || state === "missing") return null;
  return (
    <section className="task-schematic" aria-label={t.taskSchematic}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2>{t.taskSchematic}</h2>
        <div className="flex items-center gap-3">
          <a href={src} target="_blank" rel="noopener" title={t.taskSchematicOpen}
            className="inline-flex items-center gap-1 text-xs font-semibold text-muted hover:text-ink">
            SVG <LinkArrow />
          </a>
          <button type="button" className="cfe-action" disabled={state !== "ready"}
            aria-label={t.schematicExpand} title={t.schematicExpand}
            aria-haspopup="dialog" aria-expanded={expanded} onClick={() => setExpanded(true)}>
            <ExpandOutlined aria-hidden /> <span className="max-[360px]:sr-only">{t.schematicExpand}</span>
          </button>
        </div>
      </div>
      <div className="task-drawing">
        {state === "ready" && (
          <AntImage
            src={src}
            alt={`${t.taskSchematic}: ${title}`}
            aria-label={t.taskSchematicOpen}
            width="100%"
            height="100%"
            classNames={{ popup: { root: "schematic-preview" } }}
            preview={{
              cover: false,
              open: expanded,
              onOpenChange: setExpanded,
              actionsRender: (bar, { icons }) => cloneElement(bar, {}, icons.zoomOutIcon, icons.zoomInIcon),
            }}
          />
        )}
      </div>
    </section>
  );
}
