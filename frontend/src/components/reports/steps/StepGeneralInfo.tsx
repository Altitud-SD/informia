"use client";

import { useReportWorkspace } from "@/hooks/useReportWorkspace";

export function StepGeneralInfo() {
  const { report, updateReportField, saveAll, setStep } = useReportWorkspace();

  return (
    <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-medium text-slate-700">Título del informe</label>
          <input
            type="text"
            value={report.report_title}
            onChange={(e) => updateReportField("report_title", e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700">Fecha de evaluación</label>
          <input
            type="date"
            value={report.evaluation_date}
            onChange={(e) => updateReportField("evaluation_date", e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700">Escolaridad / Ocupación actual</label>
          <input
            type="text"
            value={report.education_snapshot}
            onChange={(e) => updateReportField("education_snapshot", e.target.value)}
            placeholder="Ej. 2° Año Nivel Secundario"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700">Derivado / Solicitado por</label>
          <input
            type="text"
            value={report.referral_source}
            onChange={(e) => updateReportField("referral_source", e.target.value)}
            placeholder="Ej. A pedido de la familia y neurólogo tratante"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-700">
          Motivo de consulta y notas en bruto de entrevista inicial / anamnesis
        </label>
        <textarea
          rows={5}
          value={report.reason_for_consultation}
          onChange={(e) => updateReportField("reason_for_consultation", e.target.value)}
          placeholder="Pegá o escribí acá lo referido por padres/escuela/paciente, diagnósticos previos, historia escolar..."
          className="mt-1 w-full rounded-lg border border-slate-300 p-3 text-sm leading-relaxed focus:border-brand-600 focus:outline-none"
        />
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-700">
          Observación de la conducta y actitud ante la evaluación
        </label>
        <textarea
          rows={4}
          value={report.attitude_during_eval}
          onChange={(e) => updateReportField("attitude_during_eval", e.target.value)}
          placeholder="Ej. Ingresa sin dificultad, vínculo afectivo positivo, atención lábil, requiere redireccionamiento..."
          className="mt-1 w-full rounded-lg border border-slate-300 p-3 text-sm leading-relaxed focus:border-brand-600 focus:outline-none"
        />
      </div>

      <div className="flex justify-end pt-2">
        <button
          type="button"
          onClick={() => {
            void saveAll(false);
            setStep(2);
          }}
          className="rounded-lg bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-800"
        >
          Continuar a Batería de Tests
        </button>
      </div>
    </section>
  );
}
