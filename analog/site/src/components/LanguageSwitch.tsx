import SegmentTrack from "../design-system/SegmentTrack";
import { useLocale } from "../lib/i18n";

export default function LanguageSwitch() {
  const { locale, setLocale, t } = useLocale();
  return (
    <SegmentTrack
      className="site-language"
      role="group"
      aria-label={locale === "zh" ? "语言" : "Language"}
    >
      <button
        type="button"
        lang="en"
        title={t.langToEn}
        aria-pressed={locale === "en"}
        onClick={() => setLocale("en")}
      >
        EN
      </button>
      <button
        type="button"
        lang="zh-CN"
        title={t.langToZh}
        aria-pressed={locale === "zh"}
        onClick={() => setLocale("zh")}
      >
        中文
      </button>
    </SegmentTrack>
  );
}
