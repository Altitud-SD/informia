"use client";

import { useState } from "react";
import { CheckCircle2, Eye, EyeOff, FileText, FileUp, Loader2, Trash2, Upload } from "lucide-react";
import { AlertBanner } from "@/components/ui/AlertBanner";
import { Button } from "@/components/ui/Button";
import { CardSection } from "@/components/ui/Card";
import { DocumentTypeIcon } from "@/components/ui/DocumentTypeIcon";
import { TextField } from "@/components/ui/FormField";
import { useProfileSettings } from "@/hooks/useProfileSettings";
import type { ProfessionalProfile, ReportType } from "@/types";

const ACCEPTED_STYLE_FILES =
  ".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document";

const STYLE_TABS: ReadonlyArray<{ id: ReportType; label: string }> = [
  { id: "tests", label: "Informes de Tests (3)" },
  { id: "evolutive", label: "Informes Evolutivos (3)" },
];

export function ProfileSettingsForm({ initialProfile }: { initialProfile: ProfessionalProfile }) {
  const {
    profile,
    firstName,
    lastName,
    updateFirstName,
    updateLastName,
    activeStyleTab,
    setActiveStyleTab,
    styleExamplesByType,
    styleFilesMetaByType,
    includeSignatureData,
    saving,
    savedOk,
    uploadingSignature,
    signaturePreviewUrl,
    extractingKey,
    extractionNotice,
    errorMessage,
    clearExtractionNotice,
    updateField,
    updateExample,
    toggleIncludeSignatureData,
    removeExample,
    handleSave,
    handleSignatureUpload,
    handleRemoveSignature,
    handleStyleFileUpload,
  } = useProfileSettings(initialProfile);

  const [expandedSlotKey, setExpandedSlotKey] = useState<string | null>(null);
  const currentExamples = styleExamplesByType[activeStyleTab] ?? [];
  const currentFilesMeta = styleFilesMetaByType[activeStyleTab] ?? {};

  return (
    <form onSubmit={(e) => void handleSave(e)} className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-ink">Mi Perfil</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Configurá tus datos, tu firma digital y tus modelos de informes para guiar el estilo de
          redacción.
        </p>
      </header>

      <CardSection className="space-y-5">
        <fieldset className="space-y-4">
          <legend className="text-base font-semibold text-ink">Datos profesionales y firma</legend>

          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              label="Nombre"
              type="text"
              value={firstName}
              onChange={(e) => updateFirstName(e.target.value)}
            />
            <TextField
              label="Apellido"
              type="text"
              value={lastName}
              onChange={(e) => updateLastName(e.target.value)}
            />
            <TextField
              label="Título"
              type="text"
              value={profile.title}
              onChange={(e) => updateField("title", e.target.value)}
            />
            <TextField
              label="Matrículas"
              type="text"
              value={profile.license_info}
              onChange={(e) => updateField("license_info", e.target.value)}
            />
          </div>

          <div className="space-y-3 rounded-xl border border-line-subtle bg-surface-hover p-4">
            <div>
              <span className="block text-xs font-semibold text-ink-secondary">
                Imagen de firma digital (PNG/JPG)
              </span>
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <label className="inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-lg border border-line bg-surface px-3 py-2 text-xs font-semibold text-ink-secondary transition hover:bg-surface-subtle focus-within:ring-2 focus-within:ring-focus-ring">
                  <Upload className="h-4 w-4" aria-hidden="true" />
                  {uploadingSignature
                    ? "Subiendo..."
                    : profile.signature_path
                      ? "Cambiar firma"
                      : "Subir firma"}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp"
                    disabled={uploadingSignature}
                    onChange={(e) => void handleSignatureUpload(e)}
                    className="sr-only"
                  />
                </label>
                {profile.signature_path && (
                  <>
                    <span className="inline-flex items-center gap-1 rounded-full border border-success-border bg-success-bg px-2.5 py-0.5 text-[11px] font-bold text-success-ink">
                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                      Firma cargada
                    </span>
                    <button
                      type="button"
                      disabled={uploadingSignature}
                      onClick={() => void handleRemoveSignature()}
                      className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-line-subtle bg-surface px-2.5 py-1 text-xs font-medium text-ink-muted transition hover:bg-danger-bg hover:text-danger-ink"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Quitar</span>
                    </button>
                  </>
                )}
              </div>
              {signaturePreviewUrl && (
                <div className="mt-3 inline-flex rounded-lg border border-line-subtle bg-surface p-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={signaturePreviewUrl}
                    alt="Vista previa de firma digital"
                    className="max-h-20 w-auto object-contain"
                  />
                </div>
              )}
            </div>

            <label className="flex cursor-pointer items-start gap-2.5 pt-1 text-xs text-ink-secondary">
              <input
                type="checkbox"
                checked={!includeSignatureData}
                onChange={(e) => toggleIncludeSignatureData(!e.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 accent-brand-primary"
              />
              <span>
                <span className="block font-semibold text-ink">
                  No incluir datos profesionales (ya están incluidos en la firma)
                </span>
                <span className="block text-ink-muted">
                  Marcalo si tu imagen de firma ya viene con tu nombre, título y matrículas
                  impresos.
                </span>
              </span>
            </label>
          </div>
        </fieldset>
      </CardSection>

      <CardSection className="space-y-4">
        <fieldset className="space-y-4">
          <legend className="text-base font-semibold text-ink">Ejemplos de estilo propio</legend>

          <div
            role="tablist"
            aria-label="Tipo de informe para ejemplos de estilo"
            className="flex gap-1.5 rounded-xl border border-line-subtle bg-surface-subtle p-1 text-xs font-semibold"
          >
            {STYLE_TABS.map((tab) => {
              const count = (styleExamplesByType[tab.id] ?? []).filter((ex) => ex.trim()).length;
              const isActive = activeStyleTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => {
                    setActiveStyleTab(tab.id);
                    setExpandedSlotKey(null);
                  }}
                  className={`flex min-h-[40px] flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 transition ${
                    isActive
                      ? "bg-brand-cta font-bold text-ink-inverse"
                      : "text-ink-muted hover:bg-surface/70 hover:text-ink"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                      isActive
                        ? "bg-surface text-brand-cta"
                        : count > 0
                          ? "border border-success-border bg-success-bg text-success-ink"
                          : "bg-surface-muted text-ink-muted"
                    }`}
                  >
                    {count}/3
                  </span>
                </button>
              );
            })}
          </div>

          <AlertBanner
            variant="info"
            message="Evitá incluir datos personales (usá roles genéricos o iniciales). Al subirlos, el sistema los limpia automáticamente y usa los 3 modelos para respetar tu estilo."
          />

          {extractionNotice && (
            <AlertBanner
              variant="success"
              message={extractionNotice}
              onDismiss={clearExtractionNotice}
            />
          )}

          <ul className="grid gap-3">
            {[0, 1, 2].map((idx) => {
              const slotKey = `${activeStyleTab}-${idx}`;
              const isExtracting = extractingKey === slotKey;
              const currentText = currentExamples[idx] ?? "";
              const hasContent = currentText.trim().length > 0;
              const fileMeta = currentFilesMeta[idx];
              const isPreviewOpen = expandedSlotKey === slotKey && hasContent;
              const typeLabel = activeStyleTab === "evolutive" ? "evolutivo" : "tests";

              return (
                <li
                  key={slotKey}
                  className={`space-y-3 rounded-xl p-4 transition ${
                    hasContent
                      ? "border-2 border-success-border bg-success-bg/40"
                      : "border border-dashed border-line bg-surface"
                  }`}
                >
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div className="flex items-center gap-3">
                      {hasContent ? (
                        <DocumentTypeIcon kind={fileMeta?.kind ?? "document"} />
                      ) : (
                        <div
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-surface-subtle text-ink-muted"
                          aria-hidden="true"
                        >
                          <FileText className="h-5 w-5" />
                        </div>
                      )}

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate text-sm font-semibold text-ink">
                            {hasContent
                              ? fileMeta?.filename ?? `Modelo ${typeLabel} #${idx + 1}`
                              : `Ejemplo ${idx + 1}`}
                          </p>
                          {hasContent ? (
                            <span className="inline-flex items-center gap-1 rounded-full border border-success-border bg-success-bg px-2 py-0.5 text-[11px] font-bold text-success-ink">
                              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                              Cargado
                            </span>
                          ) : (
                            <span className="rounded-full bg-surface-subtle px-2 py-0.5 text-[11px] font-medium text-ink-muted">
                              Sin archivo
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-ink-muted">
                          {hasContent
                            ? "Se usará como referencia de estilo para la IA."
                            : "Subí un archivo PDF (.pdf) o Word (.docx)."}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {hasContent && (
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedSlotKey((prev) => (prev === slotKey ? null : slotKey))
                          }
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-line-subtle bg-surface px-3 py-1.5 text-xs font-semibold text-ink-secondary transition hover:bg-surface-subtle"
                        >
                          {isPreviewOpen ? (
                            <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          <span>{isPreviewOpen ? "Ocultar texto" : "Revisar y editar"}</span>
                        </button>
                      )}

                      <label
                        className={`inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition focus-within:ring-2 focus-within:ring-focus-ring ${
                          hasContent
                            ? "border border-line-subtle bg-surface text-ink-secondary hover:bg-surface-subtle"
                            : "border border-brand-soft-border bg-brand-soft-bg text-brand-soft-ink hover:bg-brand-soft-hover"
                        }`}
                      >
                        {isExtracting ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                        ) : (
                          <FileUp className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>
                          {isExtracting
                            ? "Procesando..."
                            : hasContent
                              ? "Cambiar"
                              : "Subir PDF o Word"}
                        </span>
                        <input
                          type="file"
                          accept={ACCEPTED_STYLE_FILES}
                          disabled={isExtracting}
                          onChange={(e) => void handleStyleFileUpload(activeStyleTab, idx, e)}
                          className="sr-only"
                        />
                      </label>

                      {hasContent && (
                        <button
                          type="button"
                          onClick={() => {
                            if (expandedSlotKey === slotKey) setExpandedSlotKey(null);
                            removeExample(activeStyleTab, idx);
                          }}
                          aria-label={`Quitar ejemplo de ${typeLabel} ${idx + 1}`}
                          className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-line-subtle bg-surface px-2.5 py-1.5 text-xs font-medium text-ink-muted transition hover:bg-danger-bg hover:text-danger-ink"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Quitar</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {isPreviewOpen && (
                    <div className="space-y-2 border-t border-success-border/60 pt-3">
                      <p className="text-xs text-ink-secondary">
                        Revisá el texto que se enviará a la IA y borrá o editá cualquier dato
                        sensible. Luego tocá &ldquo;Guardar perfil&rdquo;.
                      </p>
                      <textarea
                        aria-label={`Texto editable del ejemplo ${idx + 1}`}
                        rows={8}
                        value={currentText}
                        onChange={(e) => updateExample(activeStyleTab, idx, e.target.value)}
                        className="w-full rounded-lg border border-line bg-surface p-3 text-xs leading-relaxed text-ink transition focus:border-brand-600 focus-visible:ring-2 focus-visible:ring-focus-ring"
                      />
                    </div>
                  )}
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
