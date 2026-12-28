"use client";

import { useMemo, useState } from "react";
import { FileText, Sparkles } from "lucide-react";
import { GenerationModeSelector } from "@/components/reports/GenerationModeSelector";
import { PrivacyPreviewModal } from "@/components/reports/PrivacyPreviewModal";
import { AlertBanner } from "@/components/ui/AlertBanner";
import { Button } from "@/components/ui/Button";
import { CardSection } from "@/components/ui/Card";
import { TextAreaField, TextField } from "@/components/ui/FormField";
import { REFERRAL_OPTIONS } from "@/constants/clinical";
import { useReportWorkspace } from "@/hooks/useReportWorkspace";
import { detectSensitiveNotePatterns } from "@/utils/privacyCheck";
import type { ReportGenerationMode } from "@/types";

function mergeSchoolNotes(articulation: string | undefined, schoolNotes: string): string {
  const cleanArticulation = (articulation ?? "").trim();
  const cleanSchoolNotes = schoolNotes.trim();
  if (cleanArticulation && cleanSchoolNotes) {
    return `${cleanArticulation}\n${cleanSchoolNotes}`;
  }
  return articulation ?? schoolNotes;
}

export function StepEvolutiveClinical() {
  const {
    report,
    previewingPrivacy,
    generating,
    anonymizedPreview,
    clearAnonymizedPreview,
    updatePerception,
    toggleReferral,
    requestAiPreview,
    generateWithAI,
    saveAll,
    setStep,
  } = useReportWorkspace();

  const perception = report.clinical_perception;
  const [generationMode, setGenerationMode] = useState<ReportGenerationMode>("ai_assisted");
  const schoolNotesValue = useMemo(
    () => mergeSchoolNotes(perception.school_articulation, perception.key_school_notes),
    [perception.school_articulation, perception.key_school_notes]
  );

  const detectedSensitiveKinds = useMemo(
    () =>
      detectSensitiveNotePatterns([
        perception.progress_and_work_done ?? "",
        perception.next_stage_objectives ?? "",
        schoolNotesValue,
        perception.family_notifications ?? "",
        perception.general_recommendations ?? "",
      ]),
    [
      perception.progress_and_work_done,
      perception.next_stage_objectives,
      schoolNotesValue,
      perception.family_notifications,
      perception.general_recommendations,
    ]
  );

  function handleSchoolNotesChange(nextValue: string) {
    updatePerception("school_articulation", nextValue);
    if (perception.key_school_notes) {
      updatePerception("key_school_notes", "");
    }
  }

  function handleBack() {
    void saveAll(false);
    setStep(1);
  }

  function handlePrimaryAction() {
    if (generationMode === "template_from_references") {
      void generateWithAI("template_from_references");
      return;
    }
    void requestAiPreview();
  }

  return (
    <CardSection className="space-y-5">
      <header>
        <h2 className="text-base font-bold text-ink">Evaluación y Objetivos</h2>
      </header>

      <AlertBanner
        variant="info"
        message="Evitá incluir datos personales (usá roles genéricos o iniciales)."
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label="Etapa evaluada"
          type="text"
          value={perception.evaluation_period ?? ""}
          onChange={(e) => updatePerception("evaluation_period", e.target.value)}
        />
        <TextField
          label="Próxima etapa"
          type="text"
          value={perception.target_period ?? ""}
          onChange={(e) => updatePerception("target_period", e.target.value)}
        />
      </div>

      <TextAreaField
        label="Avances notados y plan de tratamiento trabajado"
        rows={4}
        value={perception.progress_and_work_done ?? ""}
        onChange={(e) => updatePerception("progress_and_work_done", e.target.value)}
        onVoiceChange={(next) => updatePerception("progress_and_work_done", next)}
      />

      <TextAreaField
        label="Objetivos de tratamiento para la próxima etapa"
        rows={4}
        value={perception.next_stage_objectives ?? ""}
        onChange={(e) => updatePerception("next_stage_objectives", e.target.value)}
        onVoiceChange={(next) => updatePerception("next_stage_objectives", next)}
      />

      <div className="grid gap-4 md:grid-cols-3">
        <TextAreaField
          label="Articulación y orientación a escuelas / instituciones"
          rows={4}
          value={schoolNotesValue}
          onChange={(e) => handleSchoolNotesChange(e.target.value)}
          onVoiceChange={handleSchoolNotesChange}
          className="flex h-full flex-col justify-between"
          textareaClassName="text-xs"
        />
        <TextAreaField
          label="Notificaciones y devolución a padres / familia"
          rows={4}
          value={perception.family_notifications ?? ""}
          onChange={(e) => updatePerception("family_notifications", e.target.value)}
          onVoiceChange={(next) => updatePerception("family_notifications", next)}
          className="flex h-full flex-col justify-between"
          textareaClassName="text-xs"
        />
        <TextAreaField
          label="Orientaciones y recomendaciones generales"
          rows={4}
          value={perception.general_recommendations ?? ""}
          onChange={(e) => updatePerception("general_recommendations", e.target.value)}
          onVoiceChange={(next) => updatePerception("general_recommendations", next)}
          className="flex h-full flex-col justify-between"
          textareaClassName="text-xs"
        />
      </div>

      <fieldset className="flex flex-wrap gap-5 rounded-lg border border-line-subtle bg-surface-hover px-4 py-3 text-xs font-semibold text-ink-secondary">
        <legend className="sr-only">Apoyos sugeridos para la próxima etapa</legend>
        <label className="inline-flex min-h-[28px] items-center gap-2">
          <input
            type="checkbox"
            checked={perception.needs_cud}
            onChange={(e) => updatePerception("needs_cud", e.target.checked)}
            className="h-4 w-4 accent-brand-primary"
          />
          Sugerir / Renovar CUD
        </label>
        <label className="inline-flex min-h-[28px] items-center gap-2">
          <input
            type="checkbox"
            checked={perception.needs_mai}
            onChange={(e) => updatePerception("needs_mai", e.target.checked)}
            className="h-4 w-4 accent-brand-primary"
          />
          Acompañamiento MAI
        </label>
        <label className="inline-flex min-h-[28px] items-center gap-2">
          <input
            type="checkbox"
            checked={perception.needs_at}
            onChange={(e) => updatePerception("needs_at", e.target.checked)}
            className="h-4 w-4 accent-brand-primary"
          />
          Acompañante Terapéutico (AT)
        </label>
      </fieldset>

      <fieldset>
        <legend className="block text-xs font-semibold text-ink-secondary">
          Tratamientos e interconsultas sugeridas
        </legend>
        <ul className="mt-2 flex flex-wrap gap-2">
          {REFERRAL_OPTIONS.map((item) => {
            const active = perception.referrals.includes(item);
            return (
              <li key={item}>
                <button
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleReferral(item)}
                  className={`min-h-[34px] rounded-full border px-3.5 py-1 text-xs font-semibold transition ${
                    active
                      ? "border-brand-cta bg-brand-cta text-ink-inverse hover:bg-brand-cta-hover"
                      : "border-line bg-surface text-ink-secondary hover:bg-surface-hover"
                  }`}
                >
                  {item}
                </button>
              </li>
            );
          })}
        </ul>
      </fieldset>

      {detectedSensitiveKinds.length > 0 && (
        <AlertBanner
          variant="info"
          message={`Detectamos un posible ${detectedSensitiveKinds.join(" / ")} en tus notas. El sistema lo ocultará automáticamente al redactar el borrador; si mencionaste nombres propios, recordá reemplazarlos por iniciales o roles.`}
        />
      )}

      <GenerationModeSelector value={generationMode} onChange={setGenerationMode} />

      <footer className="flex flex-wrap justify-between gap-3 pt-2">
        <Button variant="secondary" size="lg" onClick={handleBack}>
          Anterior
        </Button>
        <Button
          size="lg"
          loading={previewingPrivacy || generating}
          onClick={handlePrimaryAction}
          icon={
            generationMode === "template_from_references" ? (
              <FileText className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            )
          }
        >
          {previewingPrivacy
            ? "Preparando revisión..."
            : generating
              ? "Armando borrador..."
              : generationMode === "template_from_references"
                ? "Armar borrador con mis plantillas"
                : "Revisar y redactar con IA"}
        </Button>
      </footer>

      {anonymizedPreview && (
        <PrivacyPreviewModal
          preview={anonymizedPreview}
          generating={generating}
          onConfirm={(overrides) => void generateWithAI("ai_assisted", overrides)}
          onCancel={clearAnonymizedPreview}
        />
      )}
    </CardSection>
  );
}
