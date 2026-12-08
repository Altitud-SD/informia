"use client";

import { useState } from "react";
import { Calculator, Loader2, Plus } from "lucide-react";
import { useReportWorkspace } from "@/hooks/useReportWorkspace";
import { useTestCatalog } from "@/hooks/useTestCatalog";
import { TestScoreEditor } from "@/components/reports/TestScoreEditor";

export function StepTestsBattery() {
  const { templates, categoryLabels } = useTestCatalog();
  const {
    testResults,
    computing,
    addTest,
    updateTest,
    deleteTest,
    computeScores,
    saveAll,
    setStep,
  } = useReportWorkspace();

  const [selectedCode, setSelectedCode] = useState<string>(templates[0]?.code ?? "wisc_v");

  return (
    <section className="space-y-4">
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <select
            value={selectedCode}
            onChange={(e) => setSelectedCode(e.target.value)}
            className="min-w-[240px] flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
          >
            {templates.map((tpl) => (
              <option key={tpl.code} value={tpl.code}>
                {tpl.short_name} — {categoryLabels[tpl.category] ?? tpl.category}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => void addTest(selectedCode)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
          >
            <Plus className="h-4 w-4" />
            Agregar test
          </button>
        </div>

        <button
          type="button"
          onClick={() => void computeScores()}
          disabled={computing || testResults.length === 0}
          className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-semibold text-blue-800 hover:bg-blue-100 disabled:opacity-50"
        >
          {computing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Calculator className="h-4 w-4" />}
          Calcular baremos y gráficos
        </button>
      </div>

      {testResults.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          Elegí un test arriba y tocá &quot;Agregar test&quot; para cargar los puntajes del paciente.
        </div>
      ) : (
        <div className="space-y-4">
          {testResults.map((tr) => (
            <TestScoreEditor
              key={tr.id}
              testResult={tr}
              onChange={updateTest}
              onDelete={() => void deleteTest(tr.id)}
            />
          ))}
        </div>
      )}

      <div className="flex justify-end pt-2">
        <button
          type="button"
          onClick={() => {
            void saveAll(false);
            setStep(3);
          }}
          className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
        >
          Continuar a Mirada Clínica
        </button>
      </div>
    </section>
  );
}
