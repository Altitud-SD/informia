"use client";

import Link from "next/link";
import { ArrowLeft, Check, Download, Loader2, Save } from "lucide-react";
import { ReportProvider, type WorkspaceStep } from "@/context/ReportContext";
import { useReportWorkspace } from "@/hooks/useReportWorkspace";
import { StepGeneralInfo } from "@/components/reports/steps/StepGeneralInfo";
import { StepTestsBattery } from "@/components/reports/steps/StepTestsBattery";
import { StepClinicalPerception } from "@/components/reports/steps/StepClinicalPerception";
import { StepReportEditor } from "@/components/reports/steps/StepReportEditor";
import type { Patient, Report, ReportStatus, ReportTestResult } from "@/types";

function WorkspaceShell() {
  const {
    step,
    setStep,
    report,
    patient,
    testResults,
    saving,
    exporting,
    statusMessage,
    updateReportField,
    saveAll,
    exportDocx,
  } = useReportWorkspace();

  const steps: { id: WorkspaceStep; label: string }[] = [
    { id: 1, label: "1. Datos y Entrevista" },
    { id: 2, label: `2. Batería de Tests (${testResults.length})` },
    { id: 3, label: "3. Mirada Clínica" },
    { id: 4, label: "4. Informe IA y Word" },
  ];

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <Link
            href="/dashboard"
            className="mt-0.5 rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-bold text-slate-900">{patient.full_name}</h1>
              {report.age_at_evaluation && (
                <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700">
                  {report.age_at_evaluation}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500">
              Nac.: {patient.birth_date} · Eval.: {report.evaluation_date}
              {patient.school_name ? ` · ${patient.school_name}` : ""}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={report.status}
            onChange={(e) => updateReportField("status", e.target.value as ReportStatus)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700"
          >
            <option value="draft">Estado: Borrador</option>
            <option value="review">Estado: En revisión</option>
            <option value="final">Estado: Finalizado</option>
          </select>

          <button
            type="button"
            onClick={() => void saveAll(true)}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? "Guardando..." : "Guardar"}
          </button>

          <button
            type="button"
            onClick={() => void exportDocx()}
            disabled={exporting}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
          >
            {exporting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
            Descargar Word (.docx)
          </button>
        </div>
      </div>

      <div className="no-print grid grid-cols-2 gap-2 sm:grid-cols-4">
        {steps.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setStep(s.id)}
            className={`rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition ${
              step === s.id
                ? "border-blue-700 bg-blue-700 text-white shadow-sm"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      {statusMessage && (
        <div
          className={`no-print flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-medium ${
            statusMessage.type === "ok"
              ? "border border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border border-red-200 bg-red-50 text-red-800"
          }`}
        >
          {statusMessage.type === "ok" && <Check className="h-4 w-4" />}
          <span>{statusMessage.text}</span>
        </div>
      )}

      {step === 1 && <StepGeneralInfo />}
      {step === 2 && <StepTestsBattery />}
      {step === 3 && <StepClinicalPerception />}
      {step === 4 && <StepReportEditor />}
    </div>
  );
}

export function ReportWorkspace({
  userId,
  initialReport,
  patient,
  initialTestResults,
}: {
  userId: string;
  initialReport: Report;
  patient: Patient;
  initialTestResults: ReportTestResult[];
}) {
  return (
    <ReportProvider
      userId={userId}
      initialReport={initialReport}
      patient={patient}
      initialTestResults={initialTestResults}
    >
      <WorkspaceShell />
    </ReportProvider>
  );
}
