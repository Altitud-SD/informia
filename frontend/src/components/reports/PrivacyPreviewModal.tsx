"use client";

import { AlertBanner } from "@/components/ui/AlertBanner";
import { Button } from "@/components/ui/Button";
import { ModalDialog } from "@/components/ui/ModalDialog";
import type { PreviewAnonymizedResponse } from "@/types";

function PreviewField({ label, value }: { label: string; value: string }) {
  if (!value.trim()) return null;
  return (
    <div className="space-y-1">
      <h3 className="text-xs font-bold uppercase tracking-wide text-ink-muted">{label}</h3>
      <p className="whitespace-pre-wrap rounded-lg border border-line-subtle bg-surface-hover p-3 text-xs leading-relaxed text-ink">
        {value}
      </p>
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
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const isEvolutive = preview.report_type === "evolutive";
  const summaryMessage = isEvolutive
    ? `Informe evolutivo con edad (${preview.age_at_evaluation || "sin calcular"}) y ${preview.style_examples_count} modelo(s) evolutivo(s). Si notás algún nombre de un familiar o tercero que quieras reemplazar por iniciales o rol, volvé a editar antes de confirmar.`
    : `Se incluyen ${preview.tests_count} test(s), edad (${preview.age_at_evaluation || "sin calcular"}) y ${preview.style_examples_count} modelo(s) de estilo. Si notás algún nombre de un familiar o tercero que quieras reemplazar por iniciales o rol, volvé a editar antes de confirmar.`;

  return (
    <ModalDialog
      title="Revisar información antes de redactar"
      subtitle="Este es el contenido exacto que se enviará para redactar (sin nombres, DNI ni escuelas)."
      onClose={onCancel}
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-4">
        <AlertBanner variant="info" message={summaryMessage} />

        <div className="max-h-72 space-y-3 overflow-y-auto pr-1">
          {isEvolutive ? (
            <>
              <PreviewField label="Período evaluado" value={preview.evaluation_period ?? ""} />
              <PreviewField label="Próxima etapa objetivo" value={preview.target_period ?? ""} />
              <PreviewField label="Situación actual" value={preview.current_situation ?? ""} />
              <PreviewField label="Avances y plan trabajado" value={preview.progress_and_work_done ?? ""} />
              <PreviewField label="Objetivos próxima etapa" value={preview.next_stage_objectives ?? ""} />
              <PreviewField label="Articulación escolar" value={preview.school_articulation ?? ""} />
              <PreviewField label="Notificación a padres" value={preview.family_notifications ?? ""} />
              <PreviewField label="Orientaciones a la escuela" value={preview.key_school_notes} />
              <PreviewField label="Recomendaciones generales" value={preview.general_recommendations ?? ""} />
            </>
          ) : (
            <>
              <PreviewField label="Motivo de consulta y anamnesis" value={preview.reason_for_consultation} />
              <PreviewField label="Actitud y conducta" value={preview.attitude_during_eval} />
              <PreviewField label="Hipótesis clínica" value={preview.clinical_hypotheses} />
              <PreviewField label="Notas para familia" value={preview.key_family_notes} />
              <PreviewField label="Notas para escuela" value={preview.key_school_notes} />
            </>
          )}
        </div>

        <footer className="flex flex-wrap justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onCancel} disabled={generating}>
            Volver a editar
          </Button>
          <Button onClick={onConfirm} loading={generating}>
            {generating ? "Redactando..." : "Confirmar y generar borrador"}
          </Button>
        </footer>
      </div>
    </ModalDialog>
  );
}
