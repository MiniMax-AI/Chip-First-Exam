import { useEffect, useState } from "react";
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
    <section className="mt-6 sm:mt-8" aria-label={t.taskSchematic}>
      <a
        href={src}
        target="_blank"
        rel="noopener"
        title={t.taskSchematicOpen}
        className="block border-y border-line py-4"
      >
        {state === "ready" ? (
          <img
            src={src}
            alt={`${t.taskSchematic}: ${title}`}
            className="mx-auto block h-auto max-h-[75vh] w-full object-contain"
          />
        ) : (
          <div className="h-48" aria-hidden="true" />
        )}
      </a>
    </section>
  );
}
