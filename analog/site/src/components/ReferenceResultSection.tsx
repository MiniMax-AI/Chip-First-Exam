import type { ReferenceResult } from "../lib/types";
import { useLocale } from "../lib/i18n";

function duration(seconds: number | null | undefined): string {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds)) return "—";
  if (seconds < 60) return `${seconds.toFixed(seconds < 10 ? 1 : 0)}s`;
  const minutes = Math.floor(seconds / 60);
  const remaining = Math.round(seconds % 60);
  if (minutes < 60) return `${minutes}m ${remaining.toString().padStart(2, "0")}s`;
  const hours = Math.floor(minutes / 60);
  return `${hours}h ${(minutes % 60).toString().padStart(2, "0")}m`;
}

function measurementValue(value: number): string {
  if (!Number.isFinite(value)) return String(value);
  const absolute = Math.abs(value);
  if (absolute !== 0 && (absolute < 1e-4 || absolute >= 1e6)) return value.toExponential(4);
  return Number(value.toPrecision(6)).toString();
}

export default function ReferenceResultSection({ result }: { result?: ReferenceResult }) {
  const { t } = useLocale();

  if (!result) {
    return (
      <section className="mt-8 border-y border-line py-5 sm:mt-12 sm:py-7">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-bold tracking-tight sm:text-2xl">{t.referenceResultTitle}</h2>
            <p className="mt-1 text-sm leading-relaxed text-muted">{t.referenceResultPending}</p>
          </div>
          <span className="w-fit border border-amber/40 px-2 py-1 font-data text-[11px] text-amber">
            {t.referenceResultPendingBadge}
          </span>
        </div>
      </section>
    );
  }

  const passed = result.status === "passed";
  return (
    <section className="mt-8 sm:mt-12">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line pb-3">
        <div>
          <h2 className="text-lg font-bold tracking-tight sm:text-2xl">{t.referenceResultTitle}</h2>
          <p className="mt-1 max-w-3xl text-sm leading-relaxed text-muted">
            {t.referenceResultSubtitle}
          </p>
        </div>
        <span
          className={`border px-2 py-1 font-data text-[11px] ${
            passed ? "border-accent/40 text-accent" : "border-rose/40 text-rose"
          }`}
        >
          {passed ? t.referenceResultPassed : t.referenceResultFailed}
        </span>
      </div>

      <dl className="grid grid-cols-2 border-x border-b border-line sm:grid-cols-4">
        <Stat label={t.referenceResultReward} value={result.reward.toFixed(3)} />
        <Stat label={t.referenceResultChecks} value={`${result.tests_passed}/${result.tests_total}`} />
        <Stat
          label={t.referenceResultDuration}
          value={duration(result.runtime.wall_clock_seconds)}
        />
        <Stat
          label={t.referenceResultRuns}
          value={result.runtime.ngspice_runs?.toString() ?? "—"}
        />
      </dl>

      {result.metrics.length > 0 && (
        <div className="reference-table-wrap mt-5">
          <table className="reference-table">
            <thead>
              <tr>
                <th>{t.referenceResultSpecification}</th>
                <th>{t.referenceResultMetric}</th>
                <th>{t.referenceResultValue}</th>
                <th>{t.referenceResultStatus}</th>
              </tr>
            </thead>
            <tbody>
              {result.metrics.map((metric) => {
                const ok = metric.status === "pass";
                return (
                  <tr key={metric.id}>
                    <td className="reference-primary-data">{metric.specification}</td>
                    <td className="reference-primary-data reference-number-cell">
                      {measurementValue(metric.metric)}
                    </td>
                    <td className="reference-primary-data reference-number-cell">
                      {measurementValue(metric.value)}
                    </td>
                    <td className={`reference-primary-data reference-status-cell ${ok ? "reference-pass" : "reference-fail"}`}>
                      {ok ? t.referenceResultPass : t.referenceResultFail}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

    </section>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-r border-line p-3 last:border-r-0 even:border-r-0 sm:even:border-r sm:last:border-r-0">
      <dt className="font-data text-[10px] uppercase tracking-wide text-faint">{label}</dt>
      <dd className="reference-primary-data mt-1">{value}</dd>
    </div>
  );
}
