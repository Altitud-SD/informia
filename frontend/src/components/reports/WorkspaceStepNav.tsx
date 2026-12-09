"use client";

import { WORKSPACE_STEPS } from "@/constants/clinical";
import { useReportWorkspace } from "@/hooks/useReportWorkspace";

export function WorkspaceStepNav() {
  const { step, setStep, report } = useReportWorkspace();

  return (
    <nav aria-label="Pasos del informe" className="no-print">
      <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {WORKSPACE_STEPS.map((item) => {
          const isCurrent = step === item.id;
          const isStepDisabled = item.id === 4 && report.generated_sections.length === 0;

          return (
            <li key={item.id}>
              <button
                type="button"
                disabled={isStepDisabled}
                aria-current={isCurrent ? "step" : undefined}
                onClick={() => setStep(item.id)}
                className={`w-full rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition ${
                  isCurrent
                    ? "border-brand-700 bg-brand-700 text-white shadow-sm"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
                }`}
              >
                {item.label}
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
