"use client";

import { useEffect, useId, useState } from "react";
import { Building2, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { CardSection } from "@/components/ui/Card";
import { TextAreaField, TextField } from "@/components/ui/FormField";
import { FREE_TEXT_PRIVACY_HINT } from "@/constants/clinical";
import { useReportWorkspace } from "@/hooks/useReportWorkspace";
import {
  fetchGeneralClinics,
  findClinicAddress,
  loadSavedClinics,
  type SavedClinic,
} from "@/utils/clinicDirectory";
import { capitalizeFirstLetter } from "@/utils/textFormatting";

function formatCombinedDiagnosis(impression: string, codes: string[]): string {
  const cleanImpression = impression.trim();
  const cleanCodes = codes.map((c) => c.trim()).filter(Boolean);
  if (cleanImpression && cleanCodes.length > 0) {
    return `${cleanImpression} (${cleanCodes.join(", ")})`;
  }
  if (cleanImpression) return cleanImpression;
  if (cleanCodes.length > 0) return cleanCodes.join(", ");
  return "";
}

export function StepGeneralInfo() {
  const { report, updateReportField, updatePerception, saveAll, setStep } = useReportWorkspace();
  const datalistId = useId();
  const [savedClinics, setSavedClinics] = useState<SavedClinic[]>([]);

  useEffect(() => {
    let active = true;
    setSavedClinics(loadSavedClinics());
    void fetchGeneralClinics().then((clinics) => {
      if (active) {
        setSavedClinics(clinics);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const clinicName = report.clinical_perception.clinic_name ?? "";
  const clinicAddress = report.clinical_perception.clinic_address ?? "";
  const isEvolutive = report.clinical_perception.report_type === "evolutive";
  const [diagnosisAndCodes, setDiagnosisAndCodes] = useState(() =>
    formatCombinedDiagnosis(
      report.clinical_perception.diagnostic_impression ?? "",
      report.clinical_perception.diagnostic_codes ?? []
    )
  );

  function handleDiagnosisAndCodesChange(nextValue: string) {
    setDiagnosisAndCodes(nextValue);
    updatePerception("diagnostic_impression", nextValue);
    if ((report.clinical_perception.diagnostic_codes?.length ?? 0) > 0) {
      updatePerception("diagnostic_codes", []);
    }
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
          {isEvolutive ? "Datos" : "Datos generales, anamnesis y conducta"}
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
            onChange={(e) =>
              updateReportField("education_snapshot", capitalizeFirstLetter(e.target.value))
            }
          />
          {!isEvolutive && (
            <TextField
              label="Derivado / Solicitado por"
              type="text"
              value={report.referral_source}
              onChange={(e) => updateReportField("referral_source", e.target.value)}
            />
          )}
          <TextField
            label="DNI del paciente"
            type="text"
            inputMode="numeric"
            value={report.clinical_perception.patient_dni ?? ""}
            onChange={(e) => updatePerception("patient_dni", e.target.value)}
          />
          {isEvolutive && (
            <div className="space-y-2 sm:col-span-2">
              <TextField
                label="Diagnóstico y códigos"
                type="text"
                value={diagnosisAndCodes}
                onChange={(e) => handleDiagnosisAndCodesChange(e.target.value)}
                placeholder="Ej. TDAH (CIE-11: 6A05.0 / DSM-5: 314.00)"
              />
              <label className="inline-flex min-h-[28px] cursor-pointer items-center gap-2 text-xs font-semibold text-ink-secondary">
                <input
                  type="checkbox"
                  checked={report.clinical_perception.diagnosis_mode === "presumptive"}
                  onChange={(e) =>
                    updatePerception(
                      "diagnosis_mode",
                      e.target.checked ? "presumptive" : "confirmed"
                    )
                  }
                  className="h-4 w-4 accent-brand-primary"
                />
                <span>Diagnóstico presuntivo</span>
              </label>
            </div>
          )}
        </div>

        <div className="space-y-4 rounded-xl border border-line-subtle bg-surface-hover p-4">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-ink">
                <Building2 className="h-4 w-4 text-brand-primary" aria-hidden="true" />
                Consultorios disponibles
              </span>
              {savedClinics.length > 0 && (
                <span className="rounded-full bg-brand-soft-bg px-2.5 py-0.5 text-[11px] font-semibold text-brand-soft-ink">
                  {savedClinics.length}{" "}
                  {savedClinics.length === 1 ? "opción guardada" : "opciones guardadas"}
                </span>
              )}
            </div>

            {savedClinics.length > 0 ? (
              <div className="grid gap-2 sm:grid-cols-2">
                {savedClinics.map((clinic) => {
                  const isSelected =
                    clinicName.trim().toLowerCase() === clinic.name.toLowerCase();
                  return (
                    <button
                      key={clinic.name}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => handleSelectSavedClinic(clinic)}
                      className={`flex items-center justify-between gap-3 rounded-xl border-2 px-3.5 py-2.5 text-left transition ${
                        isSelected
                          ? "border-brand-cta bg-surface text-ink"
                          : "border-line-subtle bg-surface text-ink-secondary hover:border-brand-soft-border hover:bg-brand-soft-bg/50"
                      }`}
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-xs font-bold text-ink">
                          {clinic.name}
                        </span>
                        {clinic.address && (
                          <span className="mt-0.5 block truncate text-[11px] text-ink-muted">
                            {clinic.address}
                          </span>
                        )}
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
            ) : (
              <p className="rounded-lg border border-dashed border-line bg-surface px-3 py-2 text-xs text-ink-muted">
                Todavía no hay consultorios guardados. Completá los campos de abajo y, al guardar,
                quedará disponible para todos los profesionales.
              </p>
            )}
          </div>

          <div className="space-y-3 border-t border-line-subtle pt-3">
            <p className="text-xs font-semibold text-ink-secondary">
              Completar o cargar un nuevo consultorio
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <TextField
                  label="Consultorio"
                  type="text"
                  list={datalistId}
                  value={clinicName}
                  onChange={(e) => handleClinicNameChange(e.target.value)}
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
              />
            </div>
          </div>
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
          Continuar
        </Button>
      </footer>
    </CardSection>
  );
}
