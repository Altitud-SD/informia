"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { DEFAULT_CLINICAL_PERCEPTION } from "@/constants/clinical";
import { patientsService } from "@/services/patientsService";
import { reportsService } from "@/services/reportsService";
import { getTodayIsoDate } from "@/utils/dateFormat";
import { formatErrorMessage } from "@/utils/errorMessages";
import { extractPatientDni, mergePatientDniIntoNotes } from "@/utils/patientDni";
import { capitalizeFirstLetter, formatPersonNamePart } from "@/utils/textFormatting";
import type { Gender, Patient, ReportType } from "@/types";

export function useNewReportForm({
  userId,
  patients,
  patientDniById,
  onPatientCreated,
  onPatientUpdated,
}: {
  userId: string;
  patients: Patient[];
  patientDniById: Record<string, string>;
  onPatientCreated: (patient: Patient) => void;
  onPatientUpdated?: (patient: Patient) => void;
}) {
  const router = useRouter();
  const [reportType, setReportType] = useState<ReportType>("tests");
  const [patientMode, setPatientMode] = useState<"new" | "existing">("new");
  const [selectedPatientId, setSelectedPatientId] = useState(patients[0]?.id ?? "");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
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

  function updateFirstName(value: string) {
    setFirstName(formatPersonNamePart(value));
  }

  function updateLastName(value: string) {
    setLastName(formatPersonNamePart(value));
  }

  function updateEducationLevel(value: string) {
    setEducationLevel(capitalizeFirstLetter(value));
  }

  function updateSchoolName(value: string) {
    setSchoolName(capitalizeFirstLetter(value));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setErrorMessage(null);
    try {
      let patientId = selectedPatientId;
      let educationSnapshot = "";
      const cleanedDni = dni.trim();

      if (patientMode === "new" || !patientId) {
        const formattedFirst = formatPersonNamePart(firstName).trim();
        const formattedLast = formatPersonNamePart(lastName).trim();
        const fullName = [formattedFirst, formattedLast].filter(Boolean).join(" ");
        const formattedEducation = capitalizeFirstLetter(educationLevel).trim();
        const formattedSchool = capitalizeFirstLetter(schoolName).trim();

        const createdPatient = await patientsService.createPatient({
          owner_id: userId,
          full_name: fullName,
          birth_date: birthDate,
          gender,
          school_name: formattedSchool || null,
          education_level: formattedEducation,
          notes: mergePatientDniIntoNotes(null, cleanedDni),
        });
        patientId = createdPatient.id;
        educationSnapshot = createdPatient.education_level;
        onPatientCreated(createdPatient);
      } else {
        const existingPatient = patients.find((patient) => patient.id === patientId);
        educationSnapshot = existingPatient?.education_level ?? "";
        const storedDni =
          extractPatientDni(existingPatient?.notes) || (patientDniById[patientId] ?? "");
        if (cleanedDni && cleanedDni !== storedDni) {
          const updatedPatient = await patientsService.updatePatientDni(
            patientId,
            cleanedDni,
            existingPatient?.notes
          );
          onPatientUpdated?.(updatedPatient);
        }
      }

      const reportId = await reportsService.createReport({
        owner_id: userId,
        patient_id: patientId,
        report_title:
          reportType === "evolutive" ? "Informe Evolutivo" : "Informe Psicopedagógico",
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
    firstName,
    setFirstName: updateFirstName,
    lastName,
    setLastName: updateLastName,
    dni,
    setDni,
    birthDate,
    setBirthDate,
    gender,
    setGender,
    schoolName,
    setSchoolName: updateSchoolName,
    educationLevel,
    setEducationLevel: updateEducationLevel,
    evaluationDate,
    setEvaluationDate,
    creating,
    errorMessage,
    handleSubmit,
  };
}
