"use client";

import { useState } from "react";
import { FileText, Loader2, Printer, RefreshCw, ShieldCheck, Sparkles } from "lucide-react";
import { useReportWorkspace } from "@/hooks/useReportWorkspace";

export function StepReportEditor() {
  const { report, generating, regenKey, updateSection, generateWithAI, regenerateSection } =
    useReportWorkspace();

  const [regenInstructions, setRegenInstructions] = useState<Record<string, string>>({});

  return (
    <section className="space-y-4">
      <div className="no-print flex flex-col justify-between gap-3 rounded-xl border border-brand-200 bg-brand-50/70 p-4 sm:flex-row sm:items-center">
        <div className="flex items-start gap-2.5 text-xs text-brand-900">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" />
          <div>
            <p className="font-semibold">Anonimización automática activa</p>
            <p className="text-brand-800/90">
              Antes de llamar a Gemini, el backend reemplaza nombre, apellido y escuela por marcadores neutros y los restaura al volver.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void generateWithAI()}
            disabled={generating}
            className="inline-flex items-center gap-1.5 rounded-lg bg-brand-700 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-800 disabled:opacity-50"
          >
            {generating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
            {report.generated_sections.length > 0 ? "Regenerar todo el informe" : "Generar informe con IA"}
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Printer className="h-3.5 w-3.5" />
            Imprimir / PDF
          </button>
        </div>
      </div>

      {report.generated_sections.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <FileText className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-2 font-medium text-slate-700">Aún no se generó el borrador</p>
          <p className="mt-1 text-xs text-slate-500">
            Tocá &quot;Generar informe con IA&quot; para armar las secciones integrando puntajes y tu mirada clínica.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {report.generated_sections.map((sec, idx) => (
            <div key={sec.key} className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <input
                  type="text"
                  value={sec.title}
                  onChange={(e) => updateSection(idx, { title: e.target.value })}
                  className="flex-1 text-sm font-bold uppercase text-brand-950 focus:outline-none"
                />
                {sec.linked_test_code && (
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                    Incluye tabla de {sec.linked_test_code.toUpperCase()} en el Word
                  </span>
                )}
              </div>

              <textarea
                rows={Math.max(4, Math.min(14, sec.content.split("\n").length + 2))}
                value={sec.content}
                onChange={(e) => updateSection(idx, { content: e.target.value })}
                className="w-full rounded-lg border border-slate-200 p-3 text-sm leading-relaxed text-slate-800 focus:border-brand-600 focus:outline-none"
              />

              <div className="no-print flex flex-col gap-2 border-t border-slate-100 pt-2.5 sm:flex-row sm:items-center">
                <input
                  type="text"
                  value={regenInstructions[sec.key] ?? ""}
                  onChange={(e) =>
                    setRegenInstructions((prev) => ({ ...prev, [sec.key]: e.target.value }))
                  }
                  placeholder="Indicación opcional para reescribir esta sección (ej. más breve, lenguaje más simple para padres...)"
                  className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs focus:border-brand-600 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() =>
                    void regenerateSection(sec.key, regenInstructions[sec.key] ?? "")
                  }
                  disabled={regenKey === sec.key}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                >
                  {regenKey === sec.key ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <RefreshCw className="h-3.5 w-3.5" />
                  )}
                  Regenerar sección
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
