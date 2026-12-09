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
          const isStepDisabled = item.id === 4 && (report.generated_sections?.length ?? 0) === 0;

          return (
            <li key={item.id}>
              <button
                type="button"
                disabled={isStepDisabled}
                aria-current={isCurrent ? "step" : undefined}
                onClick={() => setStep(item.id)}
                className={`min-h-[42px] w-full rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition ${
                  isCurrent
                    ? "border-brand-cta bg-brand-cta text-ink-inverse shadow-sm"
                    : "border-line-subtle bg-surface text-ink-secondary hover:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-45"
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
