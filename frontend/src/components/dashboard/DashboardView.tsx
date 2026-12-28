"use client";

import { FileText, Plus } from "lucide-react";
import { AlertBanner } from "@/components/ui/AlertBanner";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { LoadingState } from "@/components/ui/LoadingState";
import { useDashboardReports } from "@/hooks/useDashboardReports";
import type { Patient, Report } from "@/types";
import { DashboardFilters } from "./DashboardFilters";
import { DashboardHeader } from "./DashboardHeader";
import { NewReportModal } from "./NewReportModal";
import { ReportCard } from "./ReportCard";

export function DashboardView({
  userId,
  initialPatients,
  initialReports,
}: {
  userId: string;
  initialPatients: Patient[];
  initialReports: Report[];
}) {
  const {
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
    clearErrorMessage,
    addCreatedPatient,
    updatePatient,
    confirmDeleteReport,
  } = useDashboardReports(userId, initialPatients, initialReports);

  return (
    <section className="space-y-6">
      <DashboardHeader onCreateReport={() => setNewReportModalOpen(true)} />

      <DashboardFilters
        search={search}
        onSearchChange={setSearch}
        statusFilter={statusFilter}
        onStatusFilterChange={(next) => void changeStatusFilter(next)}
        clinicFilter={clinicFilter}
        onClinicFilterChange={setClinicFilter}
        clinicOptions={clinicOptions}
      />

      {errorMessage && (
        <AlertBanner variant="error" message={errorMessage} onDismiss={clearErrorMessage} />
      )}

      {loadingReports ? (
        <LoadingState message="Actualizando lista de informes..." />
      ) : visibleReports.length === 0 ? (
        <EmptyState
          icon={<FileText className="h-10 w-10" aria-hidden="true" />}
          title="Todavía no hay informes para mostrar."
          description="Creá un nuevo informe para cargar los puntajes del paciente y generar el borrador."
          action={
            <Button
              onClick={() => setNewReportModalOpen(true)}
              icon={<Plus className="h-4 w-4" aria-hidden="true" />}
            >
              Crear primer informe
            </Button>
          }
        />
      ) : (
        <ul className="grid gap-3">
          {visibleReports.map((report) => (
            <li key={report.id}>
              <ReportCard report={report} onRequestDelete={setReportPendingDelete} />
            </li>
          ))}
        </ul>
      )}

      {newReportModalOpen && (
        <NewReportModal
          userId={userId}
          patients={patients}
          patientDniById={patientDniById}
          onPatientCreated={addCreatedPatient}
          onPatientUpdated={updatePatient}
          onClose={() => setNewReportModalOpen(false)}
        />
      )}

      {reportPendingDelete && (
        <ConfirmDialog
          title="Eliminar informe"
          description={`¿Seguro que querés eliminar el informe de ${
            reportPendingDelete.patients?.full_name ?? "este paciente"
          }? Esta acción no se puede deshacer.`}
          confirmLabel="Eliminar"
          loading={deletingReport}
          onConfirm={() => void confirmDeleteReport()}
          onCancel={() => setReportPendingDelete(null)}
        />
      )}
    </section>
  );
}
