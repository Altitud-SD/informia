"use client";

import { AlertBanner } from "@/components/ui/AlertBanner";
import { Button } from "@/components/ui/Button";
import { SelectField, TextField } from "@/components/ui/FormField";
import { ModalDialog } from "@/components/ui/ModalDialog";
import { useNewReportForm } from "@/hooks/useNewReportForm";
import type { Gender, Patient } from "@/types";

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
      subtitle="Registrá un paciente nuevo o elegí uno existente para una nueva evaluación."
      onClose={onClose}
    >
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
              />
              <TextField
                label="DNI"
                type="text"
                inputMode="numeric"
                value={dni}
                onChange={(e) => setDni(e.target.value)}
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
              />
              <TextField
                label="Escuela / Institución"
                type="text"
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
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
