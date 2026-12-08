"use client";

import { Loader2, Sparkles } from "lucide-react";
import { REFERRAL_OPTIONS } from "@/constants/clinical";
import { useReportWorkspace } from "@/hooks/useReportWorkspace";
import type { DiagnosisMode } from "@/types";

export function StepClinicalPerception() {
  const {
    report,
    codesText,
    setCodesText,
    generating,
    updatePerception,
    toggleReferral,
    generateWithAI,
  } = useReportWorkspace();

  const perception = report.clinical_perception;

  return (
    <section className="space-y-5 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <div>
        <h2 className="text-base font-bold text-slate-900">Tu Percepción y Criterio Clínico</h2>
        <p className="text-xs text-slate-500">
          Este apartado es el corazón del informe: explicá con tus palabras cómo se conectan los resultados
          y qué querés destacar en conclusiones y orientaciones.
        </p>
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-700">
          Hipótesis clínica y entrecruzamiento de datos (notas libres)
        </label>
        <textarea
          rows={5}
          value={perception.hypotheses}
          onChange={(e) => updatePerception("hypotheses", e.target.value)}
          placeholder="Ej. Tiene buen razonamiento verbal y perceptual, pero la atención sostenida y la memoria de trabajo tiran abajo la lectura y el CIT. No es déficit intelectual, es compromiso ejecutivo/atencional..."
          className="mt-1 w-full rounded-lg border border-slate-300 p-3 text-sm leading-relaxed focus:border-blue-600 focus:outline-none"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-medium text-slate-700">Encuadre diagnóstico</label>
          <select
            value={perception.diagnosis_mode}
            onChange={(e) => updatePerception("diagnosis_mode", e.target.value as DiagnosisMode)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          >
            <option value="presumptive">Perfil compatible / Diagnóstico presuntivo</option>
            <option value="confirmed">Diagnóstico confirmado / Encuadre clínico</option>
            <option value="inconclusive">En seguimiento / Sin diagnóstico cerrado aún</option>
            <option value="descriptive_only">Solo perfil de fortalezas y debilidades</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700">
            Códigos CIE-11 / DSM-5 (opcional, separados por coma)
          </label>
          <input
            type="text"
            value={codesText}
            onChange={(e) => setCodesText(e.target.value)}
            placeholder="Ej. CIE-11: 6A05.0, DSM-5: 314.00"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-700">Impresión diagnóstica / Cuadro</label>
        <input
          type="text"
          value={perception.diagnostic_impression}
          onChange={(e) => updatePerception("diagnostic_impression", e.target.value)}
          placeholder="Ej. Trastorno por Déficit de Atención con predominio inatento / Dislexia..."
          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
      </div>

      <div className="flex flex-wrap gap-5 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs font-medium text-slate-700">
        <label className="inline-flex items-center gap-2">
          <input
            type="checkbox"
            checked={perception.needs_cud}
            onChange={(e) => updatePerception("needs_cud", e.target.checked)}
            className="h-4 w-4 accent-blue-700"
          />
          Sugerir tramitación de CUD
        </label>
        <label className="inline-flex items-center gap-2">
          <input
            type="checkbox"
            checked={perception.needs_mai}
            onChange={(e) => updatePerception("needs_mai", e.target.checked)}
            className="h-4 w-4 accent-blue-700"
          />
          Gestionar MAI (Adecuaciones curriculares)
        </label>
        <label className="inline-flex items-center gap-2">
          <input
            type="checkbox"
            checked={perception.needs_at}
            onChange={(e) => updatePerception("needs_at", e.target.checked)}
            className="h-4 w-4 accent-blue-700"
          />
          Gestionar AT (Acompañante Terapéutico)
        </label>
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-700">
          Tratamientos e interconsultas sugeridas
        </label>
        <div className="mt-2 flex flex-wrap gap-2">
          {REFERRAL_OPTIONS.map((item) => {
            const active = perception.referrals.includes(item);
            return (
              <button
                key={item}
                type="button"
                onClick={() => toggleReferral(item)}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                  active
                    ? "border-blue-700 bg-blue-700 text-white"
                    : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                {item}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-medium text-slate-700">
            Puntos clave para Orientaciones a la Familia
          </label>
          <textarea
            rows={3}
            value={perception.key_family_notes}
            onChange={(e) => updatePerception("key_family_notes", e.target.value)}
            placeholder="Ej. Rutinas visuales en casa, psicoeducación, reevaluación en 6-8 meses..."
            className="mt-1 w-full rounded-lg border border-slate-300 p-2.5 text-xs"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700">
            Puntos clave para Orientaciones a la Escuela
          </label>
          <textarea
            rows={3}
            value={perception.key_school_notes}
            onChange={(e) => updatePerception("key_school_notes", e.target.value)}
            placeholder="Ej. Sentar adelante, fragmentar consignas, tiempo adicional en exámenes..."
            className="mt-1 w-full rounded-lg border border-slate-300 p-2.5 text-xs"
          />
        </div>
      </div>

      <div className="flex justify-end pt-2">
        <button
          type="button"
          onClick={() => void generateWithAI()}
          disabled={generating}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-800 disabled:opacity-50"
        >
          {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          {generating ? "Redactando informe con IA..." : "Generar borrador con IA"}
        </button>
      </div>
    </section>
  );
}
