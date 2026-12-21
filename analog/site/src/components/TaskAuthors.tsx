import { useLocale, type Locale } from "../lib/i18n";

function authorDisplay(authors: readonly string[] | null | undefined, locale: Locale) {
  const names = (authors ?? []).map((name) => name.trim()).filter(Boolean);
  if (names.length === 0) return null;

  return {
    names,
    formatted: new Intl.ListFormat(locale === "zh" ? "zh-CN" : "en", {
      style: "long",
      type: "conjunction",
    }).format(names),
  };
}

export default function TaskAuthors({
  authors,
  className,
}: {
  authors?: readonly string[] | null;
  className?: string;
}) {
  const { locale, t } = useLocale();
  const display = authorDisplay(authors, locale);
  if (!display) return null;

  return (
    <span className={className} title={display.formatted}>
      {t.taskBy} <span className="text-ink">{display.formatted}</span>
    </span>
  );
}

export function TaskCardAuthors({
  authors,
}: {
  authors?: readonly string[] | null;
}) {
  const { locale, t } = useLocale();
  const display = authorDisplay(authors, locale);
  if (!display) return null;
  const multiple = display.names.length > 1;

  return (
    <span
      className="group/authors relative ml-auto inline-flex min-w-0 max-w-[48%] shrink-0 items-center justify-end gap-1 font-data text-[11px] text-faint"
      aria-label={`${t.taskBy} ${display.formatted}`}
    >
      <span className="truncate text-right font-semibold leading-5 text-muted">{display.names[0]}</span>
      {multiple && (
        <>
          <MultipleAuthorsIcon />
          <span
            role="tooltip"
            className="invisible pointer-events-none absolute top-full right-0 z-30 mt-1.5 w-max max-w-64 translate-y-1 border border-line bg-bg px-2.5 py-1.5 text-left font-data text-[11px] leading-relaxed whitespace-normal text-muted opacity-0 shadow-lg transition-[opacity,transform,visibility] group-hover/authors:visible group-hover/authors:translate-y-0 group-hover/authors:opacity-100 group-focus-visible:visible group-focus-visible:translate-y-0 group-focus-visible:opacity-100"
          >
            {t.taskBy} <span className="text-ink">{display.formatted}</span>
          </span>
        </>
      )}
    </span>
  );
}

function MultipleAuthorsIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.35"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="size-3.5 shrink-0 text-muted"
    >
      <circle cx="5.75" cy="4.5" r="2.15" />
      <path d="M1.9 13c0-2.2 1.7-3.7 3.85-3.7S9.6 10.8 9.6 13" />
      <path d="M10.2 2.6a2.15 2.15 0 0 1 0 3.8" />
      <path d="M10.8 9.45c1.9.25 3.3 1.6 3.3 3.55" />
    </svg>
  );
}
