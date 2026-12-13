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
    <header className="no-print flex flex-col justify-between gap-4 rounded-xl border border-line-subtle bg-surface p-4 shadow-sm sm:flex-row sm:items-center">
      <div>
        <Link
          href="/dashboard"
          className="inline-flex min-h-[32px] items-center gap-1 text-xs font-semibold text-ink-muted transition hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Volver a Informes
        </Link>
        <div className="mt-1 flex flex-wrap items-center gap-2.5">
          <h1 className="text-xl font-bold text-ink">{patient.full_name}</h1>
          <StatusBadge status={report.status} />
        </div>
        <dl className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-ink-muted">
          {report.clinical_perception?.patient_dni?.trim() && (
            <div>
              <dt className="sr-only">DNI</dt>
              <dd>DNI: {report.clinical_perception.patient_dni.trim()}</dd>
            </div>
          )}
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

        {(report.generated_sections?.length ?? 0) > 0 && (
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
