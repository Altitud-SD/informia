"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { FilePlus2, Search, Trash2, UserPlus } from "lucide-react";
import { REPORT_STATUS_BADGE } from "@/constants/clinical";
import { reportsService } from "@/services/reportsService";
import { NewReportModal } from "@/components/dashboard/NewReportModal";
import type { Patient, Report } from "@/types";

export function DashboardView({
  userId,
  initialPatients,
  initialReports,
}: {
  userId: string;
  initialPatients: Patient[];
  initialReports: Report[];
}) {
  const [patients, setPatients] = useState<Patient[]>(initialPatients);
  const [reports, setReports] = useState<Report[]>(initialReports);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [showModal, setShowModal] = useState(false);

  const filteredReports = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reports.filter((r) => {
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (!q) return true;
      const patName = r.patients?.full_name?.toLowerCase() ?? "";
      const school = r.patients?.school_name?.toLowerCase() ?? "";
      return (
        patName.includes(q) ||
        school.includes(q) ||
        r.report_title.toLowerCase().includes(q)
      );
    });
  }, [reports, search, statusFilter]);

  async function handleDeleteReport(id: string, patientName: string) {
    if (!confirm(`¿Eliminar el informe de ${patientName}? Esta acción no se puede deshacer.`)) {
      return;
    }
    try {
      await reportsService.deleteReport(id);
      setReports((prev) => prev.filter((r) => r.id !== id));
    } catch {
      // ignore or display toast
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Informes Psicopedagógicos</h1>
          <p className="text-sm text-slate-500">
            {reports.length} {reports.length === 1 ? "informe registrado" : "informes registrados"} ·{" "}
            {patients.length} {patients.length === 1 ? "paciente" : "pacientes"}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-800"
        >
          <FilePlus2 className="h-4 w-4" />
          Nuevo Informe
        </button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nombre del paciente o escuela..."
            className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm focus:border-brand-600 focus:outline-none"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-brand-600 focus:outline-none"
        >
          <option value="all">Todos los estados</option>
          <option value="draft">Borrador</option>
          <option value="review">En revisión</option>
          <option value="final">Finalizado</option>
        </select>
      </div>

      {filteredReports.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <UserPlus className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-3 font-medium text-slate-700">Todavía no hay informes que coincidan</p>
          <p className="mt-1 text-sm text-slate-500">
            Hacé clic en &quot;Nuevo Informe&quot; para cargar el primer paciente y su batería de tests.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Paciente</th>
                <th className="hidden px-4 py-3 sm:table-cell">Escolaridad / Institución</th>
                <th className="px-4 py-3">Evaluación</th>
                <th className="px-4 py-3">Estado</th>
                <th className="px-4 py-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredReports.map((rep) => {
                const badge = REPORT_STATUS_BADGE[rep.status] ?? REPORT_STATUS_BADGE.draft;
                return (
                  <tr key={rep.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-medium text-slate-900">
                      <Link href={`/reports/${rep.id}`} className="hover:text-brand-700 hover:underline">
                        {rep.patients?.full_name ?? "Paciente"}
                      </Link>
                      {rep.age_at_evaluation && (
                        <span className="block text-xs font-normal text-slate-500">
                          {rep.age_at_evaluation}
                        </span>
                      )}
                    </td>
                    <td className="hidden px-4 py-3 text-slate-600 sm:table-cell">
                      <div>{rep.education_snapshot || rep.patients?.education_level || "—"}</div>
                      {rep.patients?.school_name && (
                        <div className="text-xs text-slate-400">{rep.patients.school_name}</div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{rep.evaluation_date}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${badge.classes}`}>
                        {badge.label}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <Link
                          href={`/reports/${rep.id}`}
                          className="rounded-md border border-slate-200 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                        >
                          Abrir
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDeleteReport(rep.id, rep.patients?.full_name ?? "este paciente")}
                          title="Eliminar informe"
                          className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {showModal && (
        <NewReportModal
          userId={userId}
          patients={patients}
          onPatientCreated={(pat) => setPatients((prev) => [...prev, pat])}
          onClose={() => setShowModal(false)}
        />
      )}
    </div>
  );
}
