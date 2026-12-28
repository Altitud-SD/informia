"use client";

import { useMemo, useState } from "react";
import { FileText, Sparkles } from "lucide-react";
import { GenerationModeSelector } from "@/components/reports/GenerationModeSelector";
import { PrivacyPreviewModal } from "@/components/reports/PrivacyPreviewModal";
import { AlertBanner } from "@/components/ui/AlertBanner";
import { Button } from "@/components/ui/Button";
import { CardSection } from "@/components/ui/Card";
import { SelectField, TextAreaField, TextField } from "@/components/ui/FormField";
import {
  DIAGNOSIS_MODE_OPTIONS,
  FREE_TEXT_PRIVACY_HINT,
  REFERRAL_OPTIONS,
} from "@/constants/clinical";
import { useReportWorkspace } from "@/hooks/useReportWorkspace";
import { detectSensitiveNotePatterns } from "@/utils/privacyCheck";
import type { DiagnosisMode, ReportGenerationMode } from "@/types";

export function StepClinicalPerception() {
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
  const [codesText, setCodesText] = useState(() =>
    (perception.diagnostic_codes || []).join(", ")
  );

  const detectedSensitiveKinds = useMemo(
    () =>
      detectSensitiveNotePatterns([
        report.reason_for_consultation,
        report.attitude_during_eval,
        perception.hypotheses,
        perception.key_family_notes,
        perception.key_school_notes,
      ]),
    [
      report.reason_for_consultation,
      report.attitude_during_eval,
      perception.hypotheses,
      perception.key_family_notes,
      perception.key_school_notes,
    ]
  );

  function handleCodesChange(rawValue: string) {
    setCodesText(rawValue);
    const parsedCodes = rawValue
      .split(",")
      .map((code) => code.trim())
      .filter(Boolean);
    updatePerception("diagnostic_codes", parsedCodes);
  }

  function handleBack() {
    void saveAll(false);
    setStep(2);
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
        <h2 className="text-base font-bold text-ink">Tu Percepción y Criterio Clínico</h2>
        <p className="mt-1 text-xs text-ink-muted">
          Este apartado es el corazón del informe: explicá con tus palabras cómo se conectan los
          resultados y qué querés destacar en conclusiones y orientaciones.
        </p>
      </header>

      <TextAreaField
        label="Hipótesis clínica y entrecruzamiento de datos (notas libres)"
        rows={5}
        value={perception.hypotheses}
        onChange={(e) => updatePerception("hypotheses", e.target.value)}
        onVoiceChange={(next) => updatePerception("hypotheses", next)}
        hint={FREE_TEXT_PRIVACY_HINT}
        placeholder="Ej. Tiene buen razonamiento verbal y perceptual, pero la atención sostenida y la memoria de trabajo tiran abajo la lectura y el CIT. No es déficit intelectual, es compromiso ejecutivo/atencional..."
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          label="Encuadre diagnóstico"
          value={perception.diagnosis_mode}
          onChange={(e) => updatePerception("diagnosis_mode", e.target.value as DiagnosisMode)}
        >
          {DIAGNOSIS_MODE_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </SelectField>

        <TextField
          label="Códigos CIE-11 / DSM-5 (opcional, separados por coma)"
          type="text"
          value={codesText}
          onChange={(e) => handleCodesChange(e.target.value)}
          onVoiceChange={handleCodesChange}
          placeholder="Ej. CIE-11: 6A05.0, DSM-5: 314.00"
        />
      </div>

      <TextField
        label="Impresión diagnóstica / Cuadro"
        type="text"
        value={perception.diagnostic_impression}
        onChange={(e) => updatePerception("diagnostic_impression", e.target.value)}
        onVoiceChange={(next) => updatePerception("diagnostic_impression", next)}
        placeholder="Ej. Trastorno por Déficit de Atención con predominio inatento / Dislexia..."
      />

      <fieldset className="flex flex-wrap gap-5 rounded-lg border border-line-subtle bg-surface-hover px-4 py-3 text-xs font-semibold text-ink-secondary">
        <legend className="sr-only">Apoyos administrativos sugeridos</legend>
        <label className="inline-flex min-h-[28px] items-center gap-2">
          <input
            type="checkbox"
            checked={perception.needs_cud}
            onChange={(e) => updatePerception("needs_cud", e.target.checked)}
            className="h-4 w-4 accent-brand-primary"
          />
          Sugerir CUD
        </label>
        <label className="inline-flex min-h-[28px] items-center gap-2">
          <input
            type="checkbox"
            checked={perception.needs_mai}
            onChange={(e) => updatePerception("needs_mai", e.target.checked)}
            className="h-4 w-4 accent-brand-primary"
          />
          Gestionar MAI
        </label>
        <label className="inline-flex min-h-[28px] items-center gap-2">
          <input
            type="checkbox"
            checked={perception.needs_at}
            onChange={(e) => updatePerception("needs_at", e.target.checked)}
            className="h-4 w-4 accent-brand-primary"
          />
          Gestionar AT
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

      <div className="grid gap-4 sm:grid-cols-2">
        <TextAreaField
          label="Puntos clave para Orientaciones a la Familia"
          rows={3}
          value={perception.key_family_notes}
          onChange={(e) => updatePerception("key_family_notes", e.target.value)}
          onVoiceChange={(next) => updatePerception("key_family_notes", next)}
          hint="Evitá nombres propios o datos personales; usá roles genéricos (ej. 'los padres', 'cuidador')."
          placeholder="Ej. Rutinas visuales en casa, psicoeducación, reevaluación en 6-8 meses..."
          textareaClassName="text-xs"
        />
        <TextAreaField
          label="Puntos clave para Orientaciones a la Escuela"
          rows={3}
          value={perception.key_school_notes}
          onChange={(e) => updatePerception("key_school_notes", e.target.value)}
          onVoiceChange={(next) => updatePerception("key_school_notes", next)}
          hint="Evitá nombres propios o datos personales; usá roles genéricos (ej. 'docente', 'equipo directivo')."
          placeholder="Ej. Sentar adelante, fragmentar consignas, tiempo adicional en exámenes..."
          textareaClassName="text-xs"
        />
      </div>

      {detectedSensitiveKinds.length > 0 && (
        <AlertBanner
          variant="info"
          message={`Detectamos un posible ${detectedSensitiveKinds.join(" / ")} en tus notas. El sistema lo ocultará automáticamente al redactar el borrador; si mencionaste nombres propios, recordá reemplazarlos por iniciales o roles.`}
        />
      )}

      <GenerationModeSelector
        value={generationMode}
        onChange={setGenerationMode}
        templateDescription="Arma el borrador localmente desde la estructura de tus referencias y puntajes, sin enviar datos afuera."
      />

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
