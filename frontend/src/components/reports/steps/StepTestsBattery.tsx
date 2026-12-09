"use client";

import { useState } from "react";
import { Calculator, Plus } from "lucide-react";
import { TestScoreEditor } from "@/components/reports/TestScoreEditor";
import { AlertBanner } from "@/components/ui/AlertBanner";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { LoadingState } from "@/components/ui/LoadingState";
import { useReportWorkspace } from "@/hooks/useReportWorkspace";
import { useTestCatalog } from "@/hooks/useTestCatalog";

export function StepTestsBattery() {
  const { templates, loading: loadingCatalog, error: catalogError, reload } = useTestCatalog();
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

  const [selectedCode, setSelectedCode] = useState<string>("");
  const activeSelectedCode = selectedCode || templates[0]?.code || "";

  function handleContinue() {
    void saveAll(false);
    setStep(3);
  }

  return (
    <section aria-label="Batería de Tests" className="space-y-4">
      {catalogError && (
        <AlertBanner
          variant="error"
          message={catalogError}
          onDismiss={() => void reload()}
        />
      )}

      {loadingCatalog ? (
        <LoadingState message="Cargando catálogo de tests..." />
      ) : (
        <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center">
          <div className="flex flex-1 flex-wrap items-center gap-2">
            <select
              aria-label="Seleccionar test para agregar"
              value={activeSelectedCode}
              onChange={(e) => setSelectedCode(e.target.value)}
              disabled={templates.length === 0}
              className="min-w-[240px] flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            >
              {templates.map((template) => (
                <option key={template.code} value={template.code}>
                  {template.short_name}
                </option>
              ))}
            </select>
            <Button
              disabled={!activeSelectedCode}
              onClick={() => void addTest(activeSelectedCode)}
              icon={<Plus className="h-4 w-4" aria-hidden="true" />}
            >
              Agregar test
            </Button>
          </div>

          <Button
            variant="outlineBrand"
            size="sm"
            loading={computing}
            disabled={testResults.length === 0}
            onClick={() => void computeScores()}
            icon={<Calculator className="h-4 w-4" aria-hidden="true" />}
          >
            Calcular baremos y gráficos
          </Button>
        </div>
      )}

      {testResults.length === 0 ? (
        <EmptyState
          title="Todavía no agregaste tests a esta evaluación."
          description='Elegí un test arriba y tocá "Agregar test" para cargar los puntajes del paciente.'
        />
      ) : (
        <ul className="space-y-4">
          {testResults.map((testResult) => (
            <li key={testResult.id}>
              <TestScoreEditor
                testResult={testResult}
                onChange={updateTest}
                onDelete={() => void deleteTest(testResult.id)}
              />
            </li>
          ))}
        </ul>
      )}

      <footer className="flex justify-end pt-2">
        <Button size="lg" onClick={handleContinue}>
          Continuar a Mirada Clínica
        </Button>
      </footer>
    </section>
  );
}
