import { LATEST_EDITION } from "../lib/editions";
import {
  modelVendor,
  vendorColor,
  vendorLogo,
} from "../lib/format";
import { modelPath } from "../lib/modelRoutes";
import { V2_EVALUATION_DATES } from "../lib/releaseDates";
import { Link } from "../lib/router";

export default function ModelIdentity({
  id,
  model,
  effort,
  edition = LATEST_EDITION.id,
  pinned = false,
  variant = "row",
  link = true,
  className,
}: {
  id: string;
  model: string;
  effort: string | null;
  edition?: string;
  pinned?: boolean;
  variant?: "row" | "heading";
  link?: boolean;
  className?: string;
}) {
  const vendor = modelVendor(id);
  const logo = vendorLogo(vendor);
  const heading = variant === "heading";
  const evaluationDate = V2_EVALUATION_DATES[id];
  const modelClass = heading
    ? `min-w-0 wrap-anywhere font-data font-bold leading-tight${link ? " underline-offset-4 hover:underline" : ""}`
    : `min-w-0 truncate font-data text-[13px] font-medium sm:text-[14px]${link ? " underline-offset-2 hover:underline" : ""}`;

  const modelName = link ? (
    <Link href={modelPath(id, edition, pinned)} className={modelClass}>
      {model}
    </Link>
  ) : (
    <span className={modelClass}>{model}</span>
  );

  return (
    <span
      className={[
        "flex min-w-0 max-w-full items-center",
        heading ? "gap-2.5 sm:gap-3" : "gap-2.5",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      title={[
        effort ? `${model} [${effort}]` : model,
        evaluationDate ? `Evaluated ${evaluationDate} (UTC)` : null,
      ].filter(Boolean).join(" · ")}
      data-model-id={id}
    >
      {logo ? (
        <img
          src={logo}
          alt={vendor}
          className={heading ? "size-4 shrink-0 sm:size-5" : "size-3.5 shrink-0"}
        />
      ) : (
        <span
          className={heading ? "size-2.5 shrink-0 rounded-full" : "size-1.5 shrink-0 rounded-full"}
          style={{ background: vendorColor(vendor) }}
          aria-hidden="true"
        />
      )}
      {modelName}
      {effort && (
        <span
          className={
            heading
              ? "shrink-0 font-data text-[11px] font-normal tracking-normal text-faint sm:text-[13px]"
              : "shrink-0 font-data text-[11px] font-normal text-faint sm:text-[12px]"
          }
        >
          [{effort}]
        </span>
      )}
    </span>
  );
}
