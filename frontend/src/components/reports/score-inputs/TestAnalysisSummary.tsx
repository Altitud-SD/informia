import type { ComputedTestAnalysis } from "@/types";
import { ProfileChartSvg } from "@/components/reports/ProfileChartSvg";

export function TestAnalysisSummary({ analysis }: { analysis: ComputedTestAnalysis }) {
  if (!analysis || analysis.summary_lines.length === 0) {
    return null;
  }

  return (
    <aside
      aria-label="Lectura automática de baremos"
      className="rounded-lg border border-brand-100 bg-brand-50/50 p-3"
    >
      <h5 className="text-xs font-semibold text-brand-900">Lectura automática de baremos</h5>

      {analysis.discrepancies.length > 0 && (
        <ul className="mt-1 list-disc pl-4 text-xs font-medium text-amber-800">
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
              className="rounded bg-emerald-100 px-2 py-0.5 text-[11px] text-emerald-800"
            >
              + {strength}
            </li>
          ))}
          {analysis.weaknesses.slice(0, 6).map((weakness, idx) => (
            <li
              key={`w-${idx}`}
              className="rounded bg-rose-100 px-2 py-0.5 text-[11px] text-rose-800"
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
