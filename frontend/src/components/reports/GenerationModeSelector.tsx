"use client";

import { CheckCircle2 } from "lucide-react";
import type { ReportGenerationMode } from "@/types";

const MODE_OPTIONS: ReadonlyArray<{
  value: ReportGenerationMode;
  label: string;
  description: string;
}> = [
  {
    value: "ai_assisted",
    label: "Asistido con IA",
    description: "Redacta con IA siguiendo tus modelos.",
  },
  {
    value: "template_from_references",
    label: "Plantilla",
    description: "Arma el borrador localmente con tus modelos, sin IA.",
  },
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
                  ? "border-brand-cta bg-surface text-ink"
                  : "border-line-subtle bg-surface text-ink-secondary hover:border-brand-soft-border hover:bg-brand-soft-bg/50"
              }`}
            >
              <span className="min-w-0">
                <span className="block text-xs font-bold text-ink">{option.label}</span>
                <span className="mt-0.5 block text-[11px] leading-snug text-ink-muted">
                  {option.description}
                </span>
              </span>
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
