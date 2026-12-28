"use client";

import { useEffect, useMemo, useState } from "react";
import { reportsService } from "@/services/reportsService";
import { mergeClinicsFromReports, syncClinicsFromReports } from "@/utils/clinicDirectory";
import { formatErrorMessage } from "@/utils/errorMessages";
import { extractPatientDni } from "@/utils/patientDni";
import type { Patient, Report, ReportStatus } from "@/types";

export function useDashboardReports(
  _userId: string,
  initialPatients: Patient[],
  initialReports: Report[]
) {
  const [patients, setPatients] = useState<Patient[]>(initialPatients);
  const [reports, setReports] = useState<Report[]>(initialReports);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<ReportStatus | "all">("all");
  const [clinicFilter, setClinicFilter] = useState<string>("all");
  const [savedClinicNames, setSavedClinicNames] = useState<string[]>([]);
  const [loadingReports, setLoadingReports] = useState(false);
  const [newReportModalOpen, setNewReportModalOpen] = useState(false);
  const [reportPendingDelete, setReportPendingDelete] = useState<Report | null>(null);
  const [deletingReport, setDeletingReport] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const localMerged = mergeClinicsFromReports(reports);
    setSavedClinicNames(localMerged.map((clinic) => clinic.name));

    void syncClinicsFromReports(reports).then((synced) => {
      if (active) {
        setSavedClinicNames(synced.map((clinic) => clinic.name));
      }
    });

    return () => {
      active = false;
    };
  }, [reports]);

  const patientDniById = useMemo(() => {
    const map: Record<string, string> = {};
    for (const patient of patients) {
      const dniFromPatient = extractPatientDni(patient.notes);
      if (dniFromPatient) {
        map[patient.id] = dniFromPatient;
      }
    }
    for (const report of reports) {
      const dni = (report.clinical_perception?.patient_dni ?? "").trim();
      if (dni && report.patient_id && !map[report.patient_id]) {
        map[report.patient_id] = dni;
      }
    }
    return map;
  }, [patients, reports]);

  const clinicOptions = useMemo(() => {
    const unique = new Set<string>(savedClinicNames);
    for (const report of reports) {
      const name = (report.clinical_perception?.clinic_name ?? "").trim();
      if (name) unique.add(name);
    }
    return Array.from(unique).sort((a, b) => a.localeCompare(b, "es"));
  }, [reports, savedClinicNames]);

  async function changeStatusFilter(nextStatus: ReportStatus | "all") {
    setStatusFilter(nextStatus);
    setLoadingReports(true);
    setErrorMessage(null);
    try {
      const updated = await reportsService.listReports({ status: nextStatus });
      setReports(updated);
    } catch (err) {
      setErrorMessage(formatErrorMessage(err, "No se pudieron filtrar los informes."));
    } finally {
      setLoadingReports(false);
    }
  }

  const visibleReports = useMemo(() => {
    const query = search.trim().toLowerCase();
    const targetClinic = clinicFilter === "all" ? "" : clinicFilter.toLowerCase();

    return reports.filter((report) => {
      if (targetClinic) {
        const reportClinic = (report.clinical_perception?.clinic_name ?? "").trim().toLowerCase();
        if (reportClinic !== targetClinic) {
          return false;
        }
      }
      if (!query) return true;
      const patientName = (report.patients?.full_name ?? "").toLowerCase();
      const title = (report.report_title ?? "").toLowerCase();
      return patientName.includes(query) || title.includes(query);
    });
  }, [reports, search, clinicFilter]);

  function addCreatedPatient(patient: Patient) {
    setPatients((prev) => [...prev, patient]);
  }

  function updatePatient(updated: Patient) {
    setPatients((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
  }

  async function confirmDeleteReport() {
    if (!reportPendingDelete) return;
    setDeletingReport(true);
    setErrorMessage(null);
    try {
      await reportsService.deleteReport(reportPendingDelete.id);
      setReports((prev) => prev.filter((item) => item.id !== reportPendingDelete.id));
      setReportPendingDelete(null);
    } catch (err) {
      setErrorMessage(formatErrorMessage(err, "No se pudo eliminar el informe."));
    } finally {
      setDeletingReport(false);
    }
  }

  return {
    patients,
    patientDniById,
    visibleReports,
    search,
    setSearch,
    statusFilter,
    changeStatusFilter,
    clinicFilter,
    setClinicFilter,
    clinicOptions,
    loadingReports,
    newReportModalOpen,
    setNewReportModalOpen,
    reportPendingDelete,
    setReportPendingDelete,
    deletingReport,
    errorMessage,
    clearErrorMessage: () => setErrorMessage(null),
    addCreatedPatient,
    updatePatient,
    confirmDeleteReport,
  };
}
