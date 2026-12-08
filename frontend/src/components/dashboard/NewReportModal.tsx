"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { patientsService } from "@/services/patientsService";
import { reportsService } from "@/services/reportsService";
import type { Gender, Patient } from "@/types";

export function NewReportModal({
  userId,
  patients,
  onPatientCreated,
  onClose,
}: {
  userId: string;
  patients: Patient[];
  onPatientCreated: (patient: Patient) => void;
  onClose: () => void;
}) {
  const router = useRouter();
  const [patientMode, setPatientMode] = useState<"new" | "existing">("new");
  const [selectedPatientId, setSelectedPatientId] = useState(patients[0]?.id ?? "");

  const [fullName, setFullName] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [gender, setGender] = useState<Gender>("M");
  const [schoolName, setSchoolName] = useState("");
  const [educationLevel, setEducationLevel] = useState("");
  const [evaluationDate, setEvaluationDate] = useState(new Date().toISOString().slice(0, 10));
  const [creating, setCreating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setErrorMsg(null);
    try {
      let patId = selectedPatientId;
      let eduSnap = "";

      if (patientMode === "new" || !patId) {
        const createdPatient = await patientsService.createPatient({
          owner_id: userId,
          full_name: fullName.trim(),
          birth_date: birthDate,
          gender,
          school_name: schoolName.trim() || null,
          education_level: educationLevel.trim(),
        });
        patId = createdPatient.id;
        eduSnap = createdPatient.education_level;
        onPatientCreated(createdPatient);
      } else {
        const existing = patients.find((p) => p.id === patId);
        eduSnap = existing?.education_level ?? "";
      }

      const reportId = await reportsService.createReport({
        owner_id: userId,
        patient_id: patId,
        evaluation_date: evaluationDate,
        education_snapshot: eduSnap,
      });

      router.push(`/reports/${reportId}`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Error al crear el informe.");
      setCreating(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
        <h2 className="text-lg font-bold text-slate-900">Nuevo Informe Psicopedagógico</h2>
        <p className="text-xs text-slate-500">
          Registrá un paciente nuevo o elegí uno existente para una nueva evaluación.
        </p>

        {patients.length > 0 && (
          <div className="mt-4 flex gap-2 rounded-lg bg-slate-100 p-1 text-xs font-medium">
            <button
              type="button"
              onClick={() => setPatientMode("new")}
              className={`flex-1 rounded-md py-1.5 ${
                patientMode === "new" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600"
              }`}
            >
              Paciente nuevo
            </button>
            <button
              type="button"
              onClick={() => setPatientMode("existing")}
              className={`flex-1 rounded-md py-1.5 ${
                patientMode === "existing" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600"
              }`}
            >
              Paciente ya cargado
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          {patientMode === "existing" && patients.length > 0 ? (
            <div>
              <label className="block text-xs font-medium text-slate-700">Paciente</label>
              <select
                value={selectedPatientId}
                onChange={(e) => setSelectedPatientId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.full_name} ({p.birth_date})
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <>
              <div>
                <label className="block text-xs font-medium text-slate-700">Nombre y apellido *</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Ej. Benjamín Palacios"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700">Fecha de nacimiento *</label>
                  <input
                    type="date"
                    required
                    value={birthDate}
                    onChange={(e) => setBirthDate(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Género gramatical</label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value as Gender)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="M">Masculino (el niño / evaluado)</option>
                    <option value="F">Femenino (la niña / evaluada)</option>
                    <option value="X">Neutro</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700">Escolaridad / Ocupación</label>
                  <input
                    type="text"
                    value={educationLevel}
                    onChange={(e) => setEducationLevel(e.target.value)}
                    placeholder="Ej. 3° Año Primaria"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Escuela / Institución</label>
                  <input
                    type="text"
                    value={schoolName}
                    onChange={(e) => setSchoolName(e.target.value)}
                    placeholder="Opcional"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700">Fecha de evaluación</label>
            <input
              type="date"
              required
              value={evaluationDate}
              onChange={(e) => setEvaluationDate(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          {errorMsg && <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{errorMsg}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={creating}
              className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
            >
              {creating ? "Creando..." : "Crear y abrir"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
