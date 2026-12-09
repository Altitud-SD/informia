"use client";

import Link from "next/link";
import { ArrowRight, Trash2 } from "lucide-react";
import { CardArticle } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatDisplayDate } from "@/utils/dateFormat";
import type { Report } from "@/types";

export function ReportCard({
  report,
  onRequestDelete,
}: {
  report: Report;
  onRequestDelete: (report: Report) => void;
}) {
  const patientName = report.patients?.full_name ?? "Paciente";

  return (
    <CardArticle className="flex flex-col justify-between gap-4 p-4 transition hover:border-brand-200 sm:flex-row sm:items-center">
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-2.5">
          <h2 className="font-semibold text-slate-900">{patientName}</h2>
          <StatusBadge status={report.status} />
        </div>
        <p className="text-sm text-slate-600">{report.report_title}</p>
        <dl className="flex flex-wrap gap-x-4 text-xs text-slate-500">
          <div className="flex gap-1">
            <dt className="sr-only">Fecha de evaluación</dt>
            <dd>
              Evaluación:{" "}
              <time dateTime={report.evaluation_date}>
                {formatDisplayDate(report.evaluation_date)}
              </time>
            </dd>
          </div>
          {report.age_at_evaluation && (
            <div className="flex gap-1">
              <dt className="sr-only">Edad al evaluar</dt>
              <dd>Edad: {report.age_at_evaluation}</dd>
            </div>
          )}
          {report.education_snapshot && (
            <div className="flex gap-1">
              <dt className="sr-only">Escolaridad</dt>
              <dd>{report.education_snapshot}</dd>
            </div>
          )}
        </dl>
      </div>

      <div className="flex items-center gap-2">
        <Link
          href={`/reports/${report.id}`}
          className="inline-flex items-center gap-1.5 rounded-lg border border-brand-200 bg-brand-50 px-3.5 py-2 text-xs font-semibold text-brand-800 transition hover:bg-brand-100"
        >
          Abrir informe
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
        <button
          type="button"
          onClick={() => onRequestDelete(report)}
          aria-label={`Eliminar informe de ${patientName}`}
          title="Eliminar informe"
          className="rounded-lg p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </CardArticle>
  );
}
