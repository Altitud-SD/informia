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

  function goToStep(nextStep: 1 | 3) {
    void saveAll(false);
    setStep(nextStep);
  }

  return (
    <section aria-labelledby="battery-heading" className="space-y-4">
      <h2 id="battery-heading" className="sr-only">
        Batería de Tests Administrados
      </h2>

      {catalogError && (
        <AlertBanner variant="error" message={catalogError} onDismiss={() => void reload()} />
      )}

      {loadingCatalog ? (
        <LoadingState message="Cargando catálogo de tests..." />
      ) : (
        <div className="flex flex-col justify-between gap-3 rounded-xl border border-line-subtle bg-surface p-4 shadow-sm sm:flex-row sm:items-center">
          <div className="flex flex-1 flex-wrap items-center gap-2">
            <select
              aria-label="Seleccionar test para agregar"
              value={activeSelectedCode}
              onChange={(e) => setSelectedCode(e.target.value)}
              disabled={templates.length === 0}
              className="min-h-[40px] w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink transition focus:border-brand-600 focus-visible:ring-2 focus-visible:ring-focus-ring sm:min-w-[240px] sm:flex-1"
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
              className="w-full sm:w-auto"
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

      <footer className="flex flex-wrap justify-between gap-3 pt-2">
        <Button variant="secondary" size="lg" onClick={() => goToStep(1)}>
          Anterior
        </Button>
        <Button size="lg" onClick={() => goToStep(3)}>
          Continuar a Mirada Clínica
        </Button>
      </footer>
    </section>
  );
}
