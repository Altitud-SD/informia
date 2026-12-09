"use client";

import Link from "next/link";
import { ArrowLeft, Download, Save } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useReportWorkspace } from "@/hooks/useReportWorkspace";
import { formatDisplayDate } from "@/utils/dateFormat";

export function WorkspaceHeader() {
  const { patient, report, saving, exporting, saveAll, exportDocx } = useReportWorkspace();

  return (
    <header className="no-print flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center">
      <div>
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Volver a Informes
        </Link>
        <div className="mt-1 flex flex-wrap items-center gap-2.5">
          <h1 className="text-xl font-bold text-slate-900">{patient.full_name}</h1>
          <StatusBadge status={report.status} />
        </div>
        <dl className="mt-1 flex flex-wrap gap-x-3 text-xs text-slate-500">
          <div>
            <dt className="sr-only">Fecha de nacimiento</dt>
            <dd>
              Nac.:{" "}
              <time dateTime={patient.birth_date}>{formatDisplayDate(patient.birth_date)}</time>
            </dd>
          </div>
          {report.age_at_evaluation && (
            <div>
              <dt className="sr-only">Edad</dt>
              <dd>Edad: {report.age_at_evaluation}</dd>
            </div>
          )}
          {report.education_snapshot && (
            <div>
              <dt className="sr-only">Escolaridad</dt>
              <dd>{report.education_snapshot}</dd>
            </div>
          )}
          {patient.school_name && (
            <div>
              <dt className="sr-only">Escuela</dt>
              <dd>{patient.school_name}</dd>
            </div>
          )}
        </dl>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="secondary"
          onClick={() => void saveAll(true)}
          loading={saving}
          icon={<Save className="h-4 w-4" aria-hidden="true" />}
        >
          {saving ? "Guardando..." : "Guardar borrador"}
        </Button>

        {report.generated_sections.length > 0 && (
          <Button
            onClick={() => void exportDocx()}
            loading={exporting}
            icon={<Download className="h-4 w-4" aria-hidden="true" />}
          >
            {exporting ? "Exportando..." : "Descargar Word (.docx)"}
          </Button>
        )}
      </div>
    </header>
  );
}
