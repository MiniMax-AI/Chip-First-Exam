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
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-muted">
            <a
              href="https://arxiv.org/abs/2609.33356"
              target="_blank"
              rel="noreferrer"
              className="transition-colors hover:text-ink"
            >
              {t.footerPaper}
            </a>
            <a
              href="https://github.com/MiniMax-AI/Chip-First-Exam/tree/main/analog/tasks/2608"
              target="_blank"
              rel="noreferrer"
              className="transition-colors hover:text-ink"
            >
              {t.footerTasks}
            </a>
            <a
              href="https://github.com/MiniMax-AI/Chip-First-Exam"
              target="_blank"
              rel="noreferrer"
              className="transition-colors hover:text-ink"
            >
              {t.navGitHub}
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
