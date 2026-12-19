"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { DEFAULT_CLINICAL_PERCEPTION } from "@/constants/clinical";
import { patientsService } from "@/services/patientsService";
import { reportsService } from "@/services/reportsService";
import { getTodayIsoDate } from "@/utils/dateFormat";
import { formatErrorMessage } from "@/utils/errorMessages";
import type { Gender, Patient, ReportType } from "@/types";

export function useNewReportForm({
  userId,
  patients,
  patientDniById,
  onPatientCreated,
}: {
  userId: string;
  patients: Patient[];
  patientDniById: Record<string, string>;
  onPatientCreated: (patient: Patient) => void;
}) {
  const router = useRouter();
  const [reportType, setReportType] = useState<ReportType>("tests");
  const [patientMode, setPatientMode] = useState<"new" | "existing">("new");
  const [selectedPatientId, setSelectedPatientId] = useState(patients[0]?.id ?? "");
  const [fullName, setFullName] = useState("");
  const [dni, setDni] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [gender, setGender] = useState<Gender>("M");
  const [schoolName, setSchoolName] = useState("");
  const [educationLevel, setEducationLevel] = useState("");
  const [evaluationDate, setEvaluationDate] = useState(getTodayIsoDate);
  const [creating, setCreating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (patientMode === "existing" && selectedPatientId) {
      setDni(patientDniById[selectedPatientId] ?? "");
    } else if (patientMode === "new") {
      setDni("");
    }
  }, [patientMode, selectedPatientId, patientDniById]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setErrorMessage(null);
    try {
      let patientId = selectedPatientId;
      let educationSnapshot = "";
      const cleanedDni = dni.trim();

      if (patientMode === "new" || !patientId) {
        const createdPatient = await patientsService.createPatient({
          owner_id: userId,
          full_name: fullName.trim(),
          birth_date: birthDate,
          gender,
          school_name: schoolName.trim() || null,
          education_level: educationLevel.trim(),
        });
        patientId = createdPatient.id;
        educationSnapshot = createdPatient.education_level;
        onPatientCreated(createdPatient);
      } else {
        const existingPatient = patients.find((patient) => patient.id === patientId);
        educationSnapshot = existingPatient?.education_level ?? "";
      }

      const reportId = await reportsService.createReport({
        owner_id: userId,
        patient_id: patientId,
        report_title:
          reportType === "evolutive"
            ? "Informe Evolutivo - Área Psicopedagogía"
            : "Informe Psicopedagógico",
        evaluation_date: evaluationDate,
        education_snapshot: educationSnapshot,
        clinical_perception: {
          ...DEFAULT_CLINICAL_PERCEPTION,
          report_type: reportType,
          patient_dni: cleanedDni,
        },
      });

      router.push(`/reports/${reportId}`);
    } catch (err) {
      setErrorMessage(formatErrorMessage(err, "Error al crear el informe."));
      setCreating(false);
    }
  }

  return {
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
  };
}
