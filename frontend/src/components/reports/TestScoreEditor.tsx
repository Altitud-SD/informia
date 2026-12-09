"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, Trash2 } from "lucide-react";
import { useTestCatalog } from "@/hooks/useTestCatalog";
import { ProfileChartSvg } from "@/components/reports/ProfileChartSvg";
import type { ReportTestResult, TestTemplateGroup } from "@/types";

export function TestScoreEditor({
  testResult,
  onChange,
  onDelete,
}: {
  testResult: ReportTestResult;
  onChange: (updated: ReportTestResult) => void;
  onDelete: () => void;
}) {
  const { getByCode } = useTestCatalog();
  const template = getByCode(testResult.template_code);
  const [expanded, setExpanded] = useState(true);

  if (!template) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        Plantilla desconocida: {testResult.template_code}
      </div>
    );
  }

  const raw = (testResult.raw_scores || {}) as Record<string, unknown>;

  function setFieldValue(key: string, value: unknown) {
    onChange({
      ...testResult,
      raw_scores: {
        ...raw,
        [key]: value,
      },
    });
  }

  function renderGroupInputs(group: TestTemplateGroup) {
    const kind = group.score_kind;

    if (kind === "dual_check") {
      return (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-1.5 pr-3">Criterio</th>
                <th className="w-20 py-1.5 text-center">
                  {testResult.variant?.toLowerCase().includes("young") ? "Actual" : "Adultez"}
                </th>
                <th className="w-20 py-1.5 text-center">Infancia</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {group.items.map((item) => {
                const entry = (raw[item.key] as Record<string, boolean> | undefined) || {};
                return (
                  <tr key={item.key}>
                    <td className="py-1.5 pr-3 text-slate-800">{item.label}</td>
                    <td className="py-1.5 text-center">
                      <input
                        type="checkbox"
                        checked={Boolean(entry.adultez)}
                        onChange={(e) =>
                          setFieldValue(item.key, { ...entry, adultez: e.target.checked })
                        }
                        className="h-4 w-4 accent-brand-700"
                      />
                    </td>
                    <td className="py-1.5 text-center">
                      <input
                        type="checkbox"
                        checked={Boolean(entry.infancia)}
                        onChange={(e) =>
                          setFieldValue(item.key, { ...entry, infancia: e.target.checked })
                        }
                        className="h-4 w-4 accent-brand-700"
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      );
    }

    if (kind === "qualitative") {
      return (
        <div className="space-y-3">
          {group.items.map((item) => {
            const entry = (raw[item.key] as Record<string, string> | undefined) || {};
            const val = typeof raw[item.key] === "string" ? (raw[item.key] as string) : entry.notes || "";
            return (
              <div key={item.key}>
                <label className="block text-xs font-medium text-slate-700">{item.label}</label>
                <textarea
                  rows={2}
                  value={val}
                  onChange={(e) => setFieldValue(item.key, { notes: e.target.value })}
                  placeholder="Describí logros, errores frecuentes y apoyos necesarios..."
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs focus:border-brand-600 focus:outline-none"
                />
              </div>
            );
          })}
        </div>
      );
    }

    if (kind === "cutoff") {
      return (
        <div className="space-y-2">
          {group.items.map((item) => {
            const entry = (raw[item.key] as Record<string, string> | undefined) || {};
            return (
              <div key={item.key} className="grid grid-cols-12 items-center gap-2 text-xs">
                <span className="col-span-6 font-medium text-slate-800">{item.label}</span>
                <div className="col-span-3">
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="P. Directa"
                    value={entry.score ?? ""}
                    onChange={(e) =>
                      setFieldValue(item.key, {
                        score: e.target.value,
                        cutoff: entry.cutoff ?? String(item.default_cutoff ?? ""),
                      })
                    }
                    className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div className="col-span-3">
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder={`Corte (${item.default_cutoff ?? ""})`}
                    value={entry.cutoff ?? String(item.default_cutoff ?? "")}
                    onChange={(e) =>
                      setFieldValue(item.key, {
                        score: entry.score ?? "",
                        cutoff: e.target.value,
                      })
                    }
                    className="w-full rounded-md border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-600"
                  />
                </div>
              </div>
            );
          })}
        </div>
      );
    }

    if (kind === "raw_and_percentile" || kind === "composite_and_percentile") {
      return (
        <div className="space-y-2">
          {group.items.map((item) => {
            const entry = (raw[item.key] as Record<string, string> | undefined) || {};
            return (
              <div key={item.key} className="grid grid-cols-12 items-center gap-2 text-xs">
                <span className="col-span-5 font-medium text-slate-800">{item.label}</span>
                <input
                  type="text"
                  inputMode="decimal"
                  placeholder={kind === "composite_and_percentile" ? "Estándar" : "Bruto"}
                  value={entry.raw ?? ""}
                  onChange={(e) => setFieldValue(item.key, { ...entry, raw: e.target.value })}
                  className="col-span-2 rounded-md border border-slate-300 px-2 py-1.5 text-xs"
                />
                <input
                  type="text"
                  inputMode="decimal"
                  placeholder="Percentil"
                  value={entry.percentile ?? ""}
                  onChange={(e) => setFieldValue(item.key, { ...entry, percentile: e.target.value })}
                  className="col-span-2 rounded-md border border-slate-300 px-2 py-1.5 text-xs"
                />
                <input
                  type="text"
                  placeholder="Nota breve"
                  value={entry.note ?? ""}
                  onChange={(e) => setFieldValue(item.key, { ...entry, note: e.target.value })}
                  className="col-span-3 rounded-md border border-slate-300 px-2 py-1.5 text-xs"
                />
              </div>
            );
          })}
        </div>
      );
    }

    return (
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {group.items.map((item) => {
          const val =
            typeof raw[item.key] === "object" && raw[item.key] !== null
              ? String((raw[item.key] as Record<string, unknown>).score ?? "")
              : String(raw[item.key] ?? "");
          return (
            <label
              key={item.key}
              className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-1.5 text-xs"
            >
              <span className={`truncate ${item.is_total ? "font-bold text-brand-900" : "text-slate-700"}`}>
                {item.label}
              </span>
              <div className="flex shrink-0 items-center gap-1">
                <input
                  type="text"
                  inputMode="decimal"
                  value={val}
                  onChange={(e) => setFieldValue(item.key, e.target.value)}
                  placeholder="—"
                  className="w-16 rounded-md border border-slate-300 bg-white px-2 py-1 text-center text-xs font-semibold focus:border-brand-600 focus:outline-none"
                />
                {item.max_score !== undefined && (
                  <span className="text-[11px] text-slate-400">/ {item.max_score}</span>
                )}
              </div>
            </label>
          );
        })}
      </div>
    );
  }

  const analysis = testResult.computed_analysis;

  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="flex items-center gap-2 text-left"
        >
          {expanded ? (
            <ChevronUp className="h-4 w-4 text-slate-400" />
          ) : (
            <ChevronDown className="h-4 w-4 text-slate-400" />
          )}
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              {template.short_name}
              {testResult.variant ? ` — ${testResult.variant}` : ""}
            </h3>
          </div>
        </button>

        <div className="flex items-center gap-2">
          {template.variants.length > 0 && (
            <select
              value={testResult.variant ?? template.variants[0]}
              onChange={(e) => onChange({ ...testResult, variant: e.target.value })}
              className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs text-slate-700"
            >
              {template.variants.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={onDelete}
            title="Quitar test"
            className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {expanded && (
        <div className="space-y-5 p-4">
          {template.groups.map((group) => (
            <div key={group.id} className="space-y-2">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                {group.label}
              </h4>
              {renderGroupInputs(group)}
            </div>
          ))}

          <div>
            <label className="block text-xs font-medium text-slate-700">
              Observación clínica puntual durante esta prueba
            </label>
            <textarea
              rows={2}
              value={testResult.behavioral_observation}
              onChange={(e) => onChange({ ...testResult, behavioral_observation: e.target.value })}
              placeholder="Ej. Se fatigó hacia el final, necesitó repetición de consignas, impulsivo en ítems visuales..."
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-brand-600 focus:outline-none"
            />
          </div>

          {analysis && analysis.summary_lines?.length > 0 && (
            <div className="rounded-lg border border-brand-100 bg-brand-50/50 p-3">
              <p className="text-xs font-semibold text-brand-900">Lectura automática de baremos</p>
              {analysis.discrepancies?.length > 0 && (
                <ul className="mt-1 list-disc pl-4 text-xs font-medium text-amber-800">
                  {analysis.discrepancies.map((d, idx) => (
                    <li key={idx}>{d}</li>
                  ))}
                </ul>
              )}
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {analysis.strengths?.slice(0, 4).map((s, idx) => (
                  <span key={`s-${idx}`} className="rounded bg-emerald-100 px-2 py-0.5 text-[11px] text-emerald-800">
                    + {s}
                  </span>
                ))}
                {analysis.weaknesses?.slice(0, 6).map((w, idx) => (
                  <span key={`w-${idx}`} className="rounded bg-rose-100 px-2 py-0.5 text-[11px] text-rose-800">
                    - {w}
                  </span>
                ))}
              </div>
              {analysis.chart_series?.length > 1 && <ProfileChartSvg series={analysis.chart_series} />}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
