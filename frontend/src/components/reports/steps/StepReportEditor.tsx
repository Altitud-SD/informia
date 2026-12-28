"use client";

import { useState } from "react";
import { Copy, Download, ExternalLink, RefreshCw, Save } from "lucide-react";
import { CustomHeaderPasteBox } from "@/components/reports/CustomHeaderPasteBox";
import { AlertBanner } from "@/components/ui/AlertBanner";
import { Button } from "@/components/ui/Button";
import { CardArticle, CardSection } from "@/components/ui/Card";
import { VoiceInlineInput, VoicePlainTextArea } from "@/components/ui/VoiceDictationButton";
import { REPORT_STATUS_OPTIONS } from "@/constants/clinical";
import { useReportWorkspace } from "@/hooks/useReportWorkspace";
import type { ReportStatus } from "@/types";

export function StepReportEditor() {
  const {
    report,
    saving,
    exporting,
    copyingForGoogleDocs,
    regeneratingSectionKey,
    updateReportField,
    updateSection,
    regenerateSection,
    saveAll,
    exportDocx,
    copyForGoogleDocs,
  } = useReportWorkspace();

  const [sectionPrompts, setSectionPrompts] = useState<Record<string, string>>({});

  return (
    <section aria-labelledby="editor-heading" className="space-y-4">
      <h2 id="editor-heading" className="sr-only">
        Secciones del informe generado
      </h2>

      <CardSection className="no-print flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex items-center gap-3">
          <label htmlFor="report-status-select" className="text-xs font-semibold text-ink-secondary">
            Estado del informe:
          </label>
          <select
            id="report-status-select"
            value={report.status}
            onChange={(e) => updateReportField("status", e.target.value as ReportStatus)}
            className="min-h-[36px] rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-ink transition focus:border-brand-600 focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            {REPORT_STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <Button
          size="sm"
          loading={exporting}
          onClick={() => void exportDocx()}
          icon={<Download className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          {exporting ? "Exportando..." : "Descargar Word (.docx)"}
        </Button>
      </CardSection>

      <CustomHeaderPasteBox />

      <AlertBanner
        variant="info"
        className="no-print"
        message="Si regenerás alguna sección con una indicación puntual, evitá incluir datos personales (usá roles genéricos o iniciales)."
      />

      <ol className="space-y-4">
        {report.generated_sections.map((section, idx) => {
          const isRegenerating = regeneratingSectionKey === section.key;

          return (
            <li key={section.key}>
              <CardArticle className="p-4 sm:p-5">
                <header className="mb-3 flex flex-col justify-between gap-2.5 lg:flex-row lg:items-center">
                  <h3 className="text-sm font-bold text-brand-soft-ink">{section.title}</h3>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void regenerateSection(section.key, sectionPrompts[section.key] ?? "");
                    }}
                    className="no-print flex flex-col gap-2 sm:flex-row sm:items-start"
                  >
                    <div className="w-full sm:w-64">
                      <VoiceInlineInput
                        fieldLabel={`Indicación para regenerar ${section.title}`}
                        type="text"
                        value={sectionPrompts[section.key] ?? ""}
                        onChange={(e) =>
                          setSectionPrompts((prev) => ({
                            ...prev,
                            [section.key]: e.target.value,
                          }))
                        }
                        onChangeText={(next) =>
                          setSectionPrompts((prev) => ({
                            ...prev,
                            [section.key]: next,
                          }))
                        }
                        placeholder="Indicación opcional (ej. hacelo más breve)..."
                        className="min-h-[36px] w-full rounded-lg border border-line-subtle bg-surface px-2.5 py-1 text-xs text-ink placeholder:text-ink-muted transition focus:border-brand-600 focus-visible:ring-2 focus-visible:ring-focus-ring"
                      />
                    </div>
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

                <VoicePlainTextArea
                  fieldLabel={section.title}
                  rows={Math.max(4, Math.min(14, Math.ceil((section.content?.length ?? 0) / 95)))}
                  value={section.content ?? ""}
                  onChange={(e) => updateSection(idx, e.target.value)}
                  onChangeText={(next) => updateSection(idx, next)}
                  className="w-full rounded-lg border border-line-subtle bg-surface p-3 text-sm leading-relaxed text-ink transition focus:border-brand-600 focus-visible:ring-2 focus-visible:ring-focus-ring"
                />
              </CardArticle>
            </li>
          );
        })}
      </ol>

      <footer className="no-print flex flex-wrap items-center justify-end gap-2 pt-2">
        <a
          href="https://docs.new"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-line-subtle bg-surface px-4 py-2.5 text-sm font-semibold text-ink-secondary transition hover:bg-surface-hover"
        >
          <ExternalLink className="h-4 w-4" aria-hidden="true" />
          <span>Abrir Google Doc nuevo</span>
        </a>
        <Button
          variant="outlineBrand"
          size="lg"
          loading={copyingForGoogleDocs}
          onClick={() => void copyForGoogleDocs()}
          icon={<Copy className="h-4 w-4" aria-hidden="true" />}
        >
          {copyingForGoogleDocs ? "Copiando..." : "Copiar para Google Docs"}
        </Button>
        <Button
          variant="secondary"
          size="lg"
          loading={saving}
          onClick={() => void saveAll(true)}
          icon={<Save className="h-4 w-4" aria-hidden="true" />}
        >
          {saving ? "Guardando..." : "Guardar borrador"}
        </Button>
        <Button
          size="lg"
          loading={exporting}
          onClick={() => void exportDocx()}
          icon={<Download className="h-4 w-4" aria-hidden="true" />}
        >
          {exporting ? "Exportando..." : "Descargar Word (.docx)"}
        </Button>
      </footer>
    </section>
  );
}
