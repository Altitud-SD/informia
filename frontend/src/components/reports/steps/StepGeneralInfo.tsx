"use client";

import { useEffect, useId, useState } from "react";
import { Building2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { CardSection } from "@/components/ui/Card";
import { TextAreaField, TextField } from "@/components/ui/FormField";
import { FREE_TEXT_PRIVACY_HINT } from "@/constants/clinical";
import { useReportWorkspace } from "@/hooks/useReportWorkspace";
import {
  findClinicAddress,
  loadSavedClinics,
  type SavedClinic,
} from "@/utils/clinicDirectory";

export function StepGeneralInfo() {
  const { userId, report, updateReportField, updatePerception, saveAll, setStep } =
    useReportWorkspace();
  const datalistId = useId();
  const [savedClinics, setSavedClinics] = useState<SavedClinic[]>([]);

  useEffect(() => {
    setSavedClinics(loadSavedClinics(userId));
  }, [userId]);

  const clinicName = report.clinical_perception.clinic_name ?? "";
  const clinicAddress = report.clinical_perception.clinic_address ?? "";
  const isEvolutive = report.clinical_perception.report_type === "evolutive";
  const [dxCodesText, setDxCodesText] = useState(() =>
    (report.clinical_perception.diagnostic_codes || []).join(", ")
  );

  function handleDxCodesChange(rawValue: string) {
    setDxCodesText(rawValue);
    const parsedCodes = rawValue
      .split(",")
      .map((code) => code.trim())
      .filter(Boolean);
    updatePerception("diagnostic_codes", parsedCodes);
  }

  function handleClinicNameChange(nextName: string) {
    updatePerception("clinic_name", nextName);
    const matchedAddress = findClinicAddress(savedClinics, nextName);
    if (matchedAddress !== null) {
      updatePerception("clinic_address", matchedAddress);
    }
  }

  function handleSelectSavedClinic(clinic: SavedClinic) {
    updatePerception("clinic_name", clinic.name);
    updatePerception("clinic_address", clinic.address);
  }

  function handleContinue() {
    void saveAll(false);
    setStep(2);
  }

  return (
    <CardSection className="space-y-4">
      <header>
        <h2 className="text-base font-bold text-ink">
          {isEvolutive
            ? "Encabezamiento y datos identificatorios"
            : "Datos generales, anamnesis y conducta"}
        </h2>
      </header>

      <fieldset className="space-y-4">
        <legend className="sr-only">Información general de la evaluación</legend>

        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Título del informe"
            type="text"
            value={report.report_title}
            onChange={(e) => updateReportField("report_title", e.target.value)}
            onVoiceChange={(next) => updateReportField("report_title", next)}
          />
          <TextField
            label={isEvolutive ? "Fecha de emisión" : "Fecha de evaluación"}
            type="date"
            value={report.evaluation_date}
            onChange={(e) => updateReportField("evaluation_date", e.target.value)}
          />
          <TextField
            label="Escolaridad / Ocupación actual"
            type="text"
            value={report.education_snapshot}
            onChange={(e) => updateReportField("education_snapshot", e.target.value)}
            onVoiceChange={(next) => updateReportField("education_snapshot", next)}
          />
          {!isEvolutive && (
            <TextField
              label="Derivado / Solicitado por"
              type="text"
              value={report.referral_source}
              onChange={(e) => updateReportField("referral_source", e.target.value)}
              onVoiceChange={(next) => updateReportField("referral_source", next)}
            />
          )}
          <TextField
            label="DNI del paciente"
            type="text"
            inputMode="numeric"
            value={report.clinical_perception.patient_dni ?? ""}
            onChange={(e) => updatePerception("patient_dni", e.target.value)}
            onVoiceChange={(next) => updatePerception("patient_dni", next)}
          />
          {isEvolutive && (
            <>
              <TextField
                label="Diagnóstico (Dx)"
                type="text"
                value={report.clinical_perception.diagnostic_impression}
                onChange={(e) => updatePerception("diagnostic_impression", e.target.value)}
                onVoiceChange={(next) => updatePerception("diagnostic_impression", next)}
              />
              <TextField
                label="Códigos CIE-10 / CIE-11 / DSM-5 (opcional, por coma)"
                type="text"
                value={dxCodesText}
                onChange={(e) => handleDxCodesChange(e.target.value)}
                onVoiceChange={handleDxCodesChange}
              />
            </>
          )}
        </div>

        <div className="space-y-3 rounded-xl border border-line-subtle bg-surface-hover p-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <TextField
                label="Consultorio"
                type="text"
                list={datalistId}
                value={clinicName}
                onChange={(e) => handleClinicNameChange(e.target.value)}
                onVoiceChange={handleClinicNameChange}
              />
              <datalist id={datalistId}>
                {savedClinics.map((clinic) => (
                  <option key={clinic.name} value={clinic.name} />
                ))}
              </datalist>
            </div>

            <TextField
              label="Dirección del consultorio"
              type="text"
              value={clinicAddress}
              onChange={(e) => updatePerception("clinic_address", e.target.value)}
              onVoiceChange={(next) => updatePerception("clinic_address", next)}
            />
          </div>

          {savedClinics.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-ink-muted">
                <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                Consultorios guardados:
              </span>
              {savedClinics.map((clinic) => {
                const isSelected =
                  clinicName.trim().toLowerCase() === clinic.name.toLowerCase();
                return (
                  <button
                    key={clinic.name}
                    type="button"
                    onClick={() => handleSelectSavedClinic(clinic)}
                    className={`min-h-[28px] rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition ${
                      isSelected
                        ? "border-brand-cta bg-brand-cta text-ink-inverse"
                        : "border-line bg-surface text-ink-secondary hover:bg-surface-subtle"
                    }`}
                  >
                    {clinic.name}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {!isEvolutive && (
          <>
            <TextAreaField
              label="Motivo de consulta y notas en bruto de entrevista inicial / anamnesis"
              rows={5}
              value={report.reason_for_consultation}
              onChange={(e) => updateReportField("reason_for_consultation", e.target.value)}
              onVoiceChange={(next) => updateReportField("reason_for_consultation", next)}
              hint={FREE_TEXT_PRIVACY_HINT}
              placeholder="Pegá o escribí acá lo referido sobre el motivo de consulta, diagnósticos previos e historia escolar usando roles genéricos..."
            />

            <TextAreaField
              label="Observación de la conducta y actitud ante la evaluación"
              rows={4}
              value={report.attitude_during_eval}
              onChange={(e) => updateReportField("attitude_during_eval", e.target.value)}
              onVoiceChange={(next) => updateReportField("attitude_during_eval", next)}
              hint="Evitá incluir datos personales; usá roles genéricos o iniciales si mencionás a algún acompañante o tercero."
              placeholder="Ej. Ingresa sin dificultad, vínculo afectivo positivo, atención lábil, requiere redireccionamiento..."
            />
          </>
        )}
      </fieldset>

      <footer className="flex justify-end pt-2">
        <Button size="lg" onClick={handleContinue}>
          {isEvolutive ? "Continuar a Evolución y Objetivos" : "Continuar a Batería de Tests"}
        </Button>
      </footer>
    </CardSection>
  );
}
