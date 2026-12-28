"use client";

import { useEffect, useId, useState } from "react";
import { AlertBanner } from "@/components/ui/AlertBanner";
import { Button } from "@/components/ui/Button";
import { ModalDialog } from "@/components/ui/ModalDialog";
import type { AnonymizedOverrides, PreviewAnonymizedResponse } from "@/types";

type EditablePreviewKey = keyof AnonymizedOverrides;

interface PreviewFieldConfig {
  key: EditablePreviewKey;
  label: string;
  rows?: number;
}

const EVOLUTIVE_PREVIEW_FIELDS: ReadonlyArray<PreviewFieldConfig> = [
  { key: "current_situation", label: "Situación actual", rows: 3 },
  { key: "progress_and_work_done", label: "Avances y plan trabajado", rows: 4 },
  { key: "next_stage_objectives", label: "Objetivos próxima etapa", rows: 4 },
  { key: "school_articulation", label: "Articulación y orientación a escuelas / instituciones", rows: 3 },
  { key: "family_notifications", label: "Notificaciones y devolución a padres / familia", rows: 3 },
  { key: "key_school_notes", label: "Orientaciones a la escuela", rows: 3 },
  { key: "general_recommendations", label: "Orientaciones y recomendaciones generales", rows: 3 },
];

const TESTS_PREVIEW_FIELDS: ReadonlyArray<PreviewFieldConfig> = [
  { key: "reason_for_consultation", label: "Motivo de consulta y anamnesis", rows: 4 },
  { key: "attitude_during_eval", label: "Actitud y conducta", rows: 3 },
  { key: "clinical_hypotheses", label: "Hipótesis clínica", rows: 4 },
  { key: "key_family_notes", label: "Notas para familia", rows: 3 },
  { key: "key_school_notes", label: "Notas para escuela", rows: 3 },
];

function buildInitialDraft(
  preview: PreviewAnonymizedResponse,
  fieldConfigs: ReadonlyArray<PreviewFieldConfig>
): AnonymizedOverrides {
  const initial: AnonymizedOverrides = {};
  for (const { key } of fieldConfigs) {
    initial[key] = preview[key] ?? "";
  }
  return initial;
}

function EditablePreviewField({
  label,
  value,
  rows = 3,
  onChange,
}: {
  label: string;
  value: string;
  rows?: number;
  onChange: (nextValue: string) => void;
}) {
  const fieldId = useId();
  return (
    <div className="space-y-1">
      <label
        htmlFor={fieldId}
        className="block text-xs font-bold uppercase tracking-wide text-ink-muted"
      >
        {label}
      </label>
      <textarea
        id={fieldId}
        rows={rows}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-xs leading-relaxed text-ink transition focus:border-brand-600 focus-visible:ring-2 focus-visible:ring-focus-ring"
      />
    </div>
  );
}

export function PrivacyPreviewModal({
  preview,
  generating,
  onConfirm,
  onCancel,
}: {
  preview: PreviewAnonymizedResponse;
  generating: boolean;
  onConfirm: (overrides: AnonymizedOverrides) => void;
  onCancel: () => void;
}) {
  const isEvolutive = preview.report_type === "evolutive";
  const fieldConfigs = isEvolutive ? EVOLUTIVE_PREVIEW_FIELDS : TESTS_PREVIEW_FIELDS;
  const [draft, setDraft] = useState<AnonymizedOverrides>(() =>
    buildInitialDraft(preview, fieldConfigs)
  );

  useEffect(() => {
    setDraft(buildInitialDraft(preview, fieldConfigs));
  }, [preview, fieldConfigs]);

  const visibleFields = fieldConfigs.filter(({ key }) => (preview[key] ?? "").trim().length > 0);

  function updateField(key: EditablePreviewKey, nextValue: string) {
    setDraft((prev) => ({ ...prev, [key]: nextValue }));
  }

  return (
    <ModalDialog
      title="Revisar información antes de redactar"
      subtitle="Este es el contenido exacto que se enviará a la IA. Podés editarlo y quitar datos sensibles antes de confirmar."
      onClose={onCancel}
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-4">
        <AlertBanner
          variant="info"
          message="Revisá y editá acá cualquier dato sensible antes de enviarlo a la IA."
        />

        <div className="max-h-80 space-y-3 overflow-y-auto pr-1">
          {visibleFields.length > 0 ? (
            visibleFields.map(({ key, label, rows }) => (
              <EditablePreviewField
                key={key}
                label={label}
                rows={rows}
                value={draft[key] ?? ""}
                onChange={(nextValue) => updateField(key, nextValue)}
              />
            ))
          ) : (
            <p className="rounded-lg border border-line-subtle bg-surface-hover p-3 text-xs text-ink-muted">
              No hay notas de texto cargadas para revisar. Podés confirmar para generar el borrador.
            </p>
          )}
        </div>

        <footer className="flex flex-wrap justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onCancel} disabled={generating}>
            Volver atrás
          </Button>
          <Button onClick={() => onConfirm(draft)} loading={generating}>
            {generating ? "Redactando..." : "Confirmar y generar borrador"}
          </Button>
        </footer>
      </div>
    </ModalDialog>
  );
}
