import { useLocale } from "../lib/i18n";
import { CHANGE_LOG, type ChangeLogDay } from "../lib/changeLog";

const at = (date: string) => new Date(`${date}T00:00:00.000Z`);

/** The change log's days by month, newest first, as the page lists them. */
export function changeLogMonths(
  days: readonly ChangeLogDay[] = CHANGE_LOG,
  locale = "en-US",
): { month: string; days: ChangeLogDay[] }[] {
  const format = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" });
  const months: { month: string; days: ChangeLogDay[] }[] = [];
  for (const day of days) {
    const month = format.format(at(day.date));
    const last = months.at(-1);
    if (last?.month === month) last.days.push(day);
    else months.push({ month, days: [day] });
  }
  return months;
}

/**
 * `/changelog`: when each release opened and each model joined the leaderboard;
 * a day of several changes numbers them.
 */
export default function ChangeLogPage() {
  const { locale, t } = useLocale();
  const intl = locale === "zh" ? "zh-CN" : "en-US";
  const dayFormat = new Intl.DateTimeFormat(intl, { month: "short", day: "numeric", timeZone: "UTC" });

  return (
    <div className="mx-auto max-w-3xl px-5 pt-10 pb-20 sm:px-8 sm:pt-14 sm:pb-24" data-testid="change-log-page">
      <h1 className="text-[1.6rem] font-bold tracking-[-0.03em] sm:text-4xl">{t.changelogTitle}</h1>
      <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-muted">
        {t.changelogIntro}{" "}
        <a
          href="https://github.com/MiniMax-AI/Chip-First-Exam"
          target="_blank"
          rel="noreferrer"
          className="text-accent hover:underline"
        >
          GitHub
        </a>
        .
      </p>
      {changeLogMonths(CHANGE_LOG, intl).map(({ month, days }) => (
        <section key={month} aria-label={month} className="mt-10">
          <h2 className="border-b border-line pb-2 text-[15px] font-semibold tracking-tight">{month}</h2>
          <ol className="mt-3 grid gap-2.5">
            {days.map((day) => (
              <li
                key={day.date}
                data-testid="change-log-day"
                className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-3 text-[14px] leading-relaxed"
              >
                <time dateTime={day.date} className="pt-px text-[13px] tabular-nums text-muted">
                  {dayFormat.format(at(day.date))}
                </time>
                {day.items.length === 1 ? (
                  <span>{day.items[0]}</span>
                ) : (
                  <ol className="list-decimal space-y-0.5 pl-[1.3em]">
                    {day.items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ol>
                )}
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}
