"use client";

import type { ReportGenerationMode } from "@/types";

export function GenerationModeSelector({
  value,
  onChange,
  templateDescription,
}: {
  value: ReportGenerationMode;
  onChange: (mode: ReportGenerationMode) => void;
  templateDescription: string;
}) {
  return (
    <fieldset className="space-y-2 rounded-xl border border-line-subtle bg-surface-hover p-4">
      <legend className="text-xs font-bold text-ink">Modo de armado del borrador</legend>
      <div className="grid gap-2.5 sm:grid-cols-2">
        <label
          className={`flex cursor-pointer items-start gap-2.5 rounded-lg border p-3 text-xs transition ${
            value === "ai_assisted"
              ? "border-brand-primary bg-surface shadow-sm"
              : "border-line-subtle bg-surface/60 hover:bg-surface"
          }`}
        >
          <input
            type="radio"
            name="generation_mode"
            checked={value === "ai_assisted"}
            onChange={() => onChange("ai_assisted")}
            className="mt-0.5 h-4 w-4 accent-brand-primary"
          />
          <span>
            <span className="block font-bold text-ink">Asistido con IA (con revisión previa)</span>
            <span className="block text-ink-muted">
              Redacción clínica personalizada con tus 3 modelos, revisando antes el texto
              anonimizado.
            </span>
          </span>
        </label>

        <label
          className={`flex cursor-pointer items-start gap-2.5 rounded-lg border p-3 text-xs transition ${
            value === "template_from_references"
              ? "border-brand-primary bg-surface shadow-sm"
              : "border-line-subtle bg-surface/60 hover:bg-surface"
          }`}
        >
          <input
            type="radio"
            name="generation_mode"
            checked={value === "template_from_references"}
            onChange={() => onChange("template_from_references")}
            className="mt-0.5 h-4 w-4 accent-brand-primary"
          />
          <span>
            <span className="block font-bold text-ink">
              Plantillas de mis referencias (sin IA externa)
            </span>
            <span className="block text-ink-muted">{templateDescription}</span>
          </span>
        </label>
      </div>
    </fieldset>
  );
}
