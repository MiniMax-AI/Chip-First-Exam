import { useLocale } from "../lib/i18n";

/** Header language toggle (Lucide "languages" icon), as on Analog Bibles. */
export default function LanguageSwitch() {
  const { locale, setLocale, t } = useLocale();
  const label = locale === "en" ? t.langToZh : t.langToEn;
  return (
    <button
      type="button"
      onClick={() => setLocale(locale === "en" ? "zh" : "en")}
      aria-label={label}
      title={label}
      className="flex size-10 items-center justify-center text-muted transition-colors hover:text-ink sm:size-8"
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="m5 8 6 6" />
        <path d="m4 14 6-6 2-3" />
        <path d="M2 5h12" />
        <path d="M7 2h1" />
        <path d="m22 22-5-10-5 10" />
        <path d="M14 18h6" />
      </svg>
    </button>
  );
}
