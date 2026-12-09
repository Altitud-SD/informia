"use client";

import { useMemo, useState } from "react";
import { reportsService } from "@/services/reportsService";
import { formatErrorMessage } from "@/utils/errorMessages";
import type { Patient, Report, ReportStatus } from "@/types";

export function useDashboardReports(initialPatients: Patient[], initialReports: Report[]) {
  const [patients, setPatients] = useState<Patient[]>(initialPatients);
  const [reports, setReports] = useState<Report[]>(initialReports);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<ReportStatus | "all">("all");
  const [loadingReports, setLoadingReports] = useState(false);
  const [newReportModalOpen, setNewReportModalOpen] = useState(false);
  const [reportPendingDelete, setReportPendingDelete] = useState<Report | null>(null);
  const [deletingReport, setDeletingReport] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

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
    if (!query) return reports;
    return reports.filter((report) => {
      const patientName = (report.patients?.full_name ?? "").toLowerCase();
      const title = (report.report_title ?? "").toLowerCase();
      return patientName.includes(query) || title.includes(query);
    });
  }, [reports, search]);

  function addCreatedPatient(patient: Patient) {
    setPatients((prev) => [...prev, patient]);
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
    visibleReports,
    search,
    setSearch,
    statusFilter,
    changeStatusFilter,
    loadingReports,
    newReportModalOpen,
    setNewReportModalOpen,
    reportPendingDelete,
    setReportPendingDelete,
    deletingReport,
    errorMessage,
    clearErrorMessage: () => setErrorMessage(null),
    addCreatedPatient,
    confirmDeleteReport,
  };
}
