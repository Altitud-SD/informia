import { ProfileChartSvg } from "@/components/reports/ProfileChartSvg";
import type { ComputedTestAnalysis } from "@/types";

export function TestAnalysisSummary({ analysis }: { analysis?: ComputedTestAnalysis | null }) {
  const summaryLines = analysis?.summary_lines ?? [];
  const discrepancies = analysis?.discrepancies ?? [];
  const strengths = analysis?.strengths ?? [];
  const weaknesses = analysis?.weaknesses ?? [];
  const chartSeries = analysis?.chart_series ?? [];

  if (summaryLines.length === 0) {
    return null;
  }

  return (
    <aside
      aria-label="Lectura automática de baremos"
      className="rounded-lg border border-brand-soft-border bg-brand-soft-bg p-3"
    >
      <h4 className="text-xs font-semibold text-brand-soft-ink">Lectura automática de baremos</h4>

      {discrepancies.length > 0 && (
        <ul className="mt-1 list-disc pl-4 text-xs font-medium text-warning-ink">
          {discrepancies.map((discrepancy, idx) => (
            <li key={idx}>{discrepancy}</li>
          ))}
        </ul>
      )}

      {(strengths.length > 0 || weaknesses.length > 0) && (
        <ul className="mt-1.5 flex flex-wrap gap-1.5">
          {strengths.slice(0, 4).map((strength, idx) => (
            <li
              key={`s-${idx}`}
              className="rounded border border-success-border bg-success-bg px-2 py-0.5 text-[11px] font-medium text-success-ink"
            >
              + {strength}
            </li>
          ))}
          {weaknesses.slice(0, 6).map((weakness, idx) => (
            <li
              key={`w-${idx}`}
              className="rounded border border-danger-border bg-danger-bg px-2 py-0.5 text-[11px] font-medium text-danger-ink"
            >
              - {weakness}
            </li>
          ))}
        </ul>
      )}

      {chartSeries.length > 1 && <ProfileChartSvg series={chartSeries} />}
    </aside>
  );
}
