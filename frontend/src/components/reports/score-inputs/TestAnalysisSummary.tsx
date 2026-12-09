import { ProfileChartSvg } from "@/components/reports/ProfileChartSvg";
import type { ComputedTestAnalysis } from "@/types";

export function TestAnalysisSummary({ analysis }: { analysis: ComputedTestAnalysis }) {
  if (!analysis || analysis.summary_lines.length === 0) {
    return null;
  }

  return (
    <aside
      aria-label="Lectura automática de baremos"
      className="rounded-lg border border-brand-soft-border bg-brand-soft-bg p-3"
    >
      <h4 className="text-xs font-semibold text-brand-soft-ink">Lectura automática de baremos</h4>

      {analysis.discrepancies.length > 0 && (
        <ul className="mt-1 list-disc pl-4 text-xs font-medium text-warning-ink">
          {analysis.discrepancies.map((discrepancy, idx) => (
            <li key={idx}>{discrepancy}</li>
          ))}
        </ul>
      )}

      {(analysis.strengths.length > 0 || analysis.weaknesses.length > 0) && (
        <ul className="mt-1.5 flex flex-wrap gap-1.5">
          {analysis.strengths.slice(0, 4).map((strength, idx) => (
            <li
              key={`s-${idx}`}
              className="rounded border border-success-border bg-success-bg px-2 py-0.5 text-[11px] font-medium text-success-ink"
            >
              + {strength}
            </li>
          ))}
          {analysis.weaknesses.slice(0, 6).map((weakness, idx) => (
            <li
              key={`w-${idx}`}
              className="rounded border border-danger-border bg-danger-bg px-2 py-0.5 text-[11px] font-medium text-danger-ink"
            >
              - {weakness}
            </li>
          ))}
        </ul>
      )}

      {analysis.chart_series.length > 1 && <ProfileChartSvg series={analysis.chart_series} />}
    </aside>
  );
}
