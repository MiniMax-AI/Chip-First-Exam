import Button from "antd/es/button";
import { useLocale } from "../lib/i18n";

export default function LanguageSwitch() {
  const { locale, setLocale, t } = useLocale();
  const label = locale === "en" ? t.langToZh : t.langToEn;
  return (
    <Button
      htmlType="button"
      onClick={() => setLocale(locale === "en" ? "zh" : "en")}
      aria-label={label}
      title={label}
      className="sm:w-16! sm:px-2! sm:text-xs! max-sm:size-9! max-sm:border-transparent! min-[375px]:max-sm:size-10!"
      icon={
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
          <circle cx="12" cy="12" r="9.5" />
          <ellipse cx="12" cy="12" rx="4" ry="9.5" />
          <path d="M2.5 12h19" />
        </svg>
      }
    >
      <span className="max-sm:hidden">{locale === "en" ? "中" : "EN"}</span>
    </Button>
  );
}
