import { useLocale } from "../lib/i18n";
import { SITE_NAME } from "../lib/releaseLabels";

export default function Footer() {
  const { t } = useLocale();

  return (
    <footer className="border-t border-line-soft">
      <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8">
        <p className="max-w-4xl font-data text-[10px] leading-relaxed text-faint uppercase">
          {t.footerCanary}
        </p>

        <div className="mt-6 flex flex-col gap-4 border-t border-line-soft pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[13px] text-muted">© 2026 {SITE_NAME}</p>
        </div>
      </div>
    </footer>
  );
}
