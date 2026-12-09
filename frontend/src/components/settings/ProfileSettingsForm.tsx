"use client";

import { FileUp, Loader2, Trash2, Upload } from "lucide-react";
import { AlertBanner } from "@/components/ui/AlertBanner";
import { Button } from "@/components/ui/Button";
import { CardSection } from "@/components/ui/Card";
import { DocumentTypeIcon } from "@/components/ui/DocumentTypeIcon";
import { TextField } from "@/components/ui/FormField";
import { useProfileSettings } from "@/hooks/useProfileSettings";
import type { ProfessionalProfile } from "@/types";

const ACCEPTED_STYLE_FILES =
  ".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document";

export function ProfileSettingsForm({ initialProfile }: { initialProfile: ProfessionalProfile }) {
  const {
    profile,
    includeSignatureData,
    styleFilesMeta,
    saving,
    savedOk,
    uploadingSignature,
    extractingIndex,
    extractionNotice,
    errorMessage,
    clearExtractionNotice,
    updateField,
    toggleIncludeSignatureData,
    removeExample,
    handleSave,
    handleSignatureUpload,
    handleStyleFileUpload,
  } = useProfileSettings(initialProfile);

  return (
    <form onSubmit={(e) => void handleSave(e)} className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-ink">Mi Perfil</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Configurá tus datos, tu firma digital y tus modelos de informes para guiar el estilo de
          redacción de la IA.
        </p>
      </header>

      <CardSection className="space-y-5">
        <fieldset className="space-y-4">
          <legend className="text-base font-semibold text-ink">Datos profesionales y firma</legend>

          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              label="Nombre completo"
              type="text"
              value={profile.full_name}
              onChange={(e) => updateField("full_name", e.target.value)}
              placeholder="Lic. Claudia Fontana"
            />
            <TextField
              label="Título"
              type="text"
              value={profile.title}
              onChange={(e) => updateField("title", e.target.value)}
              placeholder="Lic. en Psicopedagogía"
            />
            <TextField
              label="Matrículas"
              type="text"
              value={profile.license_info}
              onChange={(e) => updateField("license_info", e.target.value)}
              placeholder="M.N. 202946 / M.P. 175718"
              className="sm:col-span-2"
            />
          </div>

          <div className="space-y-3 rounded-xl border border-line-subtle bg-surface-hover p-4">
            <div>
              <span className="block text-xs font-semibold text-ink-secondary">
                Imagen de firma digital (PNG/JPG opcional)
              </span>
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <label className="inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-lg border border-line bg-surface px-3 py-2 text-xs font-semibold text-ink-secondary transition hover:bg-surface-subtle focus-within:ring-2 focus-within:ring-focus-ring">
                  <Upload className="h-4 w-4" aria-hidden="true" />
                  {uploadingSignature ? "Subiendo..." : "Subir firma"}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => void handleSignatureUpload(e)}
                    className="sr-only"
                  />
                </label>
                {profile.signature_path && (
                  <span className="text-xs font-medium text-success-ink">
                    Firma cargada ({profile.signature_path})
                  </span>
                )}
              </div>
            </div>

            <label className="flex cursor-pointer items-start gap-2.5 pt-1 text-xs text-ink-secondary">
              <input
                type="checkbox"
                checked={includeSignatureData}
                onChange={(e) => toggleIncludeSignatureData(e.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 accent-brand-primary"
              />
              <span>
                <span className="block font-semibold text-ink">
                  Incluir mis datos (nombre, título y matrículas) en el documento Word
                </span>
                <span className="block text-ink-muted">
                  Desmarcalo si tu imagen de firma ya viene con todos tus datos impresos.
                </span>
              </span>
            </label>
          </div>
        </fieldset>
      </CardSection>

      <CardSection className="space-y-4">
        <fieldset className="space-y-4">
          <legend className="text-base font-semibold text-ink">
            Ejemplos de estilo propio (hasta 3 archivos PDF o Word)
          </legend>
          <p className="text-xs leading-relaxed text-ink-muted">
            Subí hasta 3 informes modelo tuyos en formato PDF o Word (.docx). Los archivos no se
            almacenan: solo se toma el estilo de redacción para que los próximos informes mantengan
            tu vocabulario y estructura.
          </p>

          {extractionNotice && (
            <AlertBanner
              variant="info"
              message={extractionNotice}
              onDismiss={clearExtractionNotice}
            />
          )}

          <ul className="grid gap-3">
            {[0, 1, 2].map((idx) => {
              const isExtracting = extractingIndex === idx;
              const currentText = profile.style_examples[idx] ?? "";
              const hasContent = currentText.trim().length > 0;
              const fileMeta = styleFilesMeta[idx];

              return (
                <li
                  key={idx}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-line-subtle bg-surface-hover p-4 sm:flex-row sm:items-center"
                >
                  <div className="flex items-center gap-3">
                    {hasContent ? (
                      <DocumentTypeIcon kind={fileMeta?.kind ?? "document"} />
                    ) : (
                      <div className="flex items-center gap-1" aria-hidden="true">
                        <DocumentTypeIcon kind="pdf" className="h-8 w-7" />
                        <DocumentTypeIcon kind="word" className="h-8 w-7" />
                      </div>
                    )}

                    <div>
                      <p className="text-sm font-semibold text-ink">
                        {hasContent
                          ? fileMeta?.filename ?? `Informe modelo #${idx + 1}`
                          : `Ejemplo de estilo #${idx + 1}`}
                      </p>
                      <p className="text-xs text-ink-muted">
                        {hasContent
                          ? "Modelo cargado correctamente"
                          : "Permitido: archivos PDF (.pdf) o Word (.docx), máx. 5 MB"}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border border-brand-soft-border bg-brand-soft-bg px-3 py-1.5 text-xs font-semibold text-brand-soft-ink transition hover:bg-brand-soft-hover focus-within:ring-2 focus-within:ring-focus-ring">
                      {isExtracting ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <FileUp className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>
                        {isExtracting
                          ? "Procesando..."
                          : hasContent
                            ? "Cambiar archivo"
                            : "Subir PDF o Word"}
                      </span>
                      <input
                        type="file"
                        accept={ACCEPTED_STYLE_FILES}
                        disabled={isExtracting}
                        onChange={(e) => void handleStyleFileUpload(idx, e)}
                        className="sr-only"
                      />
                    </label>

                    {hasContent && (
                      <button
                        type="button"
                        onClick={() => removeExample(idx)}
                        aria-label={`Quitar ejemplo de estilo ${idx + 1}`}
                        className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-line-subtle bg-surface px-2.5 py-1.5 text-xs font-medium text-ink-muted transition hover:bg-danger-bg hover:text-danger-ink"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Quitar</span>
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </fieldset>
      </CardSection>

      {errorMessage && <AlertBanner variant="error" message={errorMessage} />}
      {savedOk && <AlertBanner variant="success" message="Perfil guardado correctamente." />}

      <footer className="flex justify-end">
        <Button type="submit" loading={saving} size="lg">
          {saving ? "Guardando..." : "Guardar perfil"}
        </Button>
      </footer>
    </form>
  );
}
