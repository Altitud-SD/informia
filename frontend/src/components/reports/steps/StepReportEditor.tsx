"use client";

import { useState } from "react";
import { Download, RefreshCw, Save } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { CardArticle, CardSection } from "@/components/ui/Card";
import { REPORT_STATUS_OPTIONS } from "@/constants/clinical";
import { useReportWorkspace } from "@/hooks/useReportWorkspace";
import type { ReportStatus } from "@/types";

export function StepReportEditor() {
  const {
    report,
    saving,
    exporting,
    regeneratingSectionKey,
    updateReportField,
    updateSection,
    regenerateSection,
    saveAll,
    exportDocx,
  } = useReportWorkspace();

  const [sectionPrompts, setSectionPrompts] = useState<Record<string, string>>({});

  return (
    <section aria-label="Editor del informe generado" className="space-y-4">
      <CardSection className="no-print flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex items-center gap-3">
          <label htmlFor="report-status-select" className="text-xs font-medium text-slate-700">
            Estado del informe:
          </label>
          <select
            id="report-status-select"
            value={report.status}
            onChange={(e) => updateReportField("status", e.target.value as ReportStatus)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800"
          >
            {REPORT_STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            size="sm"
            loading={saving}
            onClick={() => void saveAll(true)}
            icon={<Save className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            Guardar cambios
          </Button>
          <Button
            size="sm"
            loading={exporting}
            onClick={() => void exportDocx()}
            icon={<Download className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            Descargar Word (.docx)
          </Button>
        </div>
      </CardSection>

      <ol className="space-y-4">
        {report.generated_sections.map((section, idx) => {
          const isRegenerating = regeneratingSectionKey === section.key;

          return (
            <li key={section.key}>
              <CardArticle className="p-5">
                <header className="mb-3 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                  <h2 className="text-sm font-bold text-brand-900">{section.title}</h2>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void regenerateSection(section.key, sectionPrompts[section.key] ?? "");
                    }}
                    className="no-print flex items-center gap-2"
                  >
                    <input
                      type="text"
                      aria-label={`Indicación para regenerar ${section.title}`}
                      value={sectionPrompts[section.key] ?? ""}
                      onChange={(e) =>
                        setSectionPrompts((prev) => ({
                          ...prev,
                          [section.key]: e.target.value,
                        }))
                      }
                      placeholder="Indicación opcional (ej. hacelo más breve)..."
                      className="w-56 rounded-lg border border-slate-200 px-2.5 py-1 text-xs"
                    />
                    <Button
                      type="submit"
                      variant="outlineBrand"
                      size="sm"
                      loading={isRegenerating}
                      icon={<RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
                    >
                      Regenerar
                    </Button>
                  </form>
                </header>

                <textarea
                  aria-label={section.title}
                  rows={Math.max(4, Math.min(14, Math.ceil(section.content.length / 95)))}
                  value={section.content}
                  onChange={(e) => updateSection(idx, e.target.value)}
                  className="w-full rounded-lg border border-slate-200 p-3 text-sm leading-relaxed text-slate-800 focus:border-brand-600 focus:outline-none"
                />
              </CardArticle>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
