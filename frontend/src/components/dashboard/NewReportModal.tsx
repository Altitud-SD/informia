"use client";

import { ClipboardList, TrendingUp } from "lucide-react";
import { AlertBanner } from "@/components/ui/AlertBanner";
import { Button } from "@/components/ui/Button";
import { SelectField, TextField } from "@/components/ui/FormField";
import { ModalDialog } from "@/components/ui/ModalDialog";
import { useNewReportForm } from "@/hooks/useNewReportForm";
import type { Gender, Patient, ReportType } from "@/types";

const REPORT_TYPE_CHOICES: ReadonlyArray<{
  value: ReportType;
  title: string;
  description: string;
  icon: typeof ClipboardList;
}> = [
  {
    value: "tests",
    title: "Informe de Tests",
    description: "Evaluación con batería estandarizada y baremos",
    icon: ClipboardList,
  },
  {
    value: "evolutive",
    title: "Informe Evolutivo",
    description: "Evolución clínica, avances, articulación y objetivos",
    icon: TrendingUp,
  },
];

export function NewReportModal({
  userId,
  patients,
  patientDniById,
  onPatientCreated,
  onClose,
}: {
  userId: string;
  patients: Patient[];
  patientDniById: Record<string, string>;
  onPatientCreated: (patient: Patient) => void;
  onClose: () => void;
}) {
  const {
    reportType,
    setReportType,
    patientMode,
    setPatientMode,
    selectedPatientId,
    setSelectedPatientId,
    fullName,
    setFullName,
    dni,
    setDni,
    birthDate,
    setBirthDate,
    gender,
    setGender,
    schoolName,
    setSchoolName,
    educationLevel,
    setEducationLevel,
    evaluationDate,
    setEvaluationDate,
    creating,
    errorMessage,
    handleSubmit,
  } = useNewReportForm({ userId, patients, patientDniById, onPatientCreated });

  return (
    <ModalDialog
      title="Nuevo Informe Psicopedagógico"
      subtitle="Elegí el tipo de informe y registrá o seleccioná al paciente."
      onClose={onClose}
    >
      <fieldset className="mb-4 space-y-2">
        <legend className="text-xs font-semibold text-ink-secondary">Tipo de informe</legend>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {REPORT_TYPE_CHOICES.map((choice) => {
            const Icon = choice.icon;
            const active = reportType === choice.value;
            return (
              <button
                key={choice.value}
                type="button"
                aria-pressed={active}
                onClick={() => setReportType(choice.value)}
                className={`flex items-start gap-2.5 rounded-xl border p-3 text-left transition ${
                  active
                    ? "border-brand-cta bg-brand-soft-bg text-ink shadow-sm"
                    : "border-line-subtle bg-surface-hover text-ink-secondary hover:bg-surface-subtle"
                }`}
              >
                <Icon
                  className={`mt-0.5 h-4 w-4 shrink-0 ${
                    active ? "text-brand-primary" : "text-ink-muted"
                  }`}
                  aria-hidden="true"
                />
                <span>
                  <span className="block text-xs font-bold text-ink">{choice.title}</span>
                  <span className="mt-0.5 block text-[11px] leading-snug text-ink-muted">
                    {choice.description}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </fieldset>

      {patients.length > 0 && (
        <div
          role="tablist"
          aria-label="Modo de selección de paciente"
          className="flex gap-2 rounded-lg bg-surface-subtle p-1 text-xs font-semibold"
        >
          <button
            type="button"
            role="tab"
            aria-selected={patientMode === "new"}
            onClick={() => setPatientMode("new")}
            className={`min-h-[34px] flex-1 rounded-md py-1.5 transition ${
              patientMode === "new"
                ? "bg-surface text-ink shadow-sm"
                : "text-ink-muted hover:text-ink"
            }`}
          >
            Paciente nuevo
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={patientMode === "existing"}
            onClick={() => setPatientMode("existing")}
            className={`min-h-[34px] flex-1 rounded-md py-1.5 transition ${
              patientMode === "existing"
                ? "bg-surface text-ink shadow-sm"
                : "text-ink-muted hover:text-ink"
            }`}
          >
            Paciente ya cargado
          </button>
        </div>
      )}

      <form onSubmit={(e) => void handleSubmit(e)} className="mt-4 space-y-3">
        {patientMode === "existing" && patients.length > 0 ? (
          <div className="space-y-3">
            <SelectField
              label="Paciente"
              value={selectedPatientId}
              onChange={(e) => setSelectedPatientId(e.target.value)}
            >
              {patients.map((patient) => (
                <option key={patient.id} value={patient.id}>
                  {patient.full_name} ({patient.birth_date})
                </option>
              ))}
            </SelectField>
            <TextField
              label="DNI"
              type="text"
              inputMode="numeric"
              value={dni}
              onChange={(e) => setDni(e.target.value)}
              onVoiceChange={setDni}
            />
          </div>
        ) : (
          <fieldset className="space-y-3">
            <legend className="sr-only">Datos del paciente nuevo</legend>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <TextField
                label="Nombre y apellido"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                onVoiceChange={setFullName}
              />
              <TextField
                label="DNI"
                type="text"
                inputMode="numeric"
                value={dni}
                onChange={(e) => setDni(e.target.value)}
                onVoiceChange={setDni}
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <TextField
                label="Fecha de nacimiento"
                type="date"
                required
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
              />
              <SelectField
                label="Género"
                value={gender}
                onChange={(e) => setGender(e.target.value as Gender)}
              >
                <option value="M">Masculino</option>
                <option value="F">Femenino</option>
                <option value="X">Neutro</option>
              </SelectField>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <TextField
                label="Escolaridad / Ocupación"
                type="text"
                value={educationLevel}
                onChange={(e) => setEducationLevel(e.target.value)}
                onVoiceChange={setEducationLevel}
              />
              <TextField
                label="Escuela / Institución"
                type="text"
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                onVoiceChange={setSchoolName}
              />
            </div>
          </fieldset>
        )}

        <TextField
          label="Fecha de evaluación"
          type="date"
          required
          value={evaluationDate}
          onChange={(e) => setEvaluationDate(e.target.value)}
        />

        {errorMessage && <AlertBanner variant="error" message={errorMessage} />}

        <footer className="flex flex-wrap justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" loading={creating}>
            {creating ? "Creando..." : "Crear y abrir"}
          </Button>
        </footer>
      </form>
    </ModalDialog>
  );
}
