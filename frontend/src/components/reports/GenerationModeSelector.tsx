"use client";

import { CheckCircle2 } from "lucide-react";
import type { ReportGenerationMode } from "@/types";

const MODE_OPTIONS: ReadonlyArray<{ value: ReportGenerationMode; label: string }> = [
  { value: "ai_assisted", label: "Asistido con IA" },
  { value: "template_from_references", label: "Plantilla" },
];

export function GenerationModeSelector({
  value,
  onChange,
}: {
  value: ReportGenerationMode;
  onChange: (mode: ReportGenerationMode) => void;
  templateDescription?: string;
}) {
  return (
    <fieldset className="space-y-2.5 rounded-xl border border-line-subtle bg-surface-hover p-4">
      <legend className="text-xs font-bold text-ink">Modo de armado del borrador</legend>
      <div className="grid gap-2.5 sm:grid-cols-2">
        {MODE_OPTIONS.map((option) => {
          const isSelected = value === option.value;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onChange(option.value)}
              className={`flex items-center justify-between gap-3 rounded-xl border-2 px-3.5 py-2.5 text-left transition ${
                isSelected
                  ? "border-brand-cta bg-brand-100 text-ink ring-2 ring-brand-primary/20"
                  : "border-line-subtle bg-surface text-ink-secondary hover:border-brand-soft-border hover:bg-brand-soft-bg/50"
              }`}
            >
              <span className="text-xs font-bold text-ink">{option.label}</span>
              {isSelected ? (
                <CheckCircle2
                  className="h-4 w-4 shrink-0 text-brand-cta"
                  aria-hidden="true"
                />
              ) : (
                <span
                  className="h-4 w-4 shrink-0 rounded-full border-2 border-line"
                  aria-hidden="true"
                />
              )}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
