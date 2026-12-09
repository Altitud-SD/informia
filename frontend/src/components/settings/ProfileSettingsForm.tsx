"use client";

import { Upload } from "lucide-react";
import { AlertBanner } from "@/components/ui/AlertBanner";
import { Button } from "@/components/ui/Button";
import { CardSection } from "@/components/ui/Card";
import { TextAreaField, TextField } from "@/components/ui/FormField";
import { useProfileSettings } from "@/hooks/useProfileSettings";
import type { ProfessionalProfile } from "@/types";

export function ProfileSettingsForm({ initialProfile }: { initialProfile: ProfessionalProfile }) {
  const {
    profile,
    saving,
    savedOk,
    uploadingSignature,
    errorMessage,
    updateField,
    updateExample,
    handleSave,
    handleSignatureUpload,
  } = useProfileSettings(initialProfile);

  return (
    <form onSubmit={(e) => void handleSave(e)} className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-ink">
          Perfil Profesional y Estilo de Redacción
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Estos datos aparecen en el membrete y firma del Word, y tus ejemplos guían el tono de la IA.
        </p>
      </header>

      <CardSection className="space-y-4">
        <fieldset className="space-y-4">
          <legend className="text-base font-semibold text-ink">
            Datos del membrete y firma
          </legend>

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
            />
            <TextField
              label="Consultorio / Dirección"
              type="text"
              value={profile.clinic_header}
              onChange={(e) => updateField("clinic_header", e.target.value)}
              placeholder="Consultorios Pellegrini — Pellegrini 889"
            />
            <TextField
              label="Email de contacto"
              type="email"
              value={profile.contact_email}
              onChange={(e) => updateField("contact_email", e.target.value)}
            />
            <TextField
              label="Teléfono / Celular"
              type="text"
              value={profile.phone}
              onChange={(e) => updateField("phone", e.target.value)}
            />
          </div>

          <div className="pt-2">
            <span className="block text-xs font-semibold text-ink-secondary">
              Imagen de firma digital (PNG/JPG opcional)
            </span>
            <div className="mt-1.5 flex flex-wrap items-center gap-3">
              <label className="inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-lg border border-line bg-surface-subtle px-3 py-2 text-xs font-semibold text-ink-secondary transition hover:bg-surface-muted focus-within:ring-2 focus-within:ring-focus-ring">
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
        </fieldset>
      </CardSection>

      <CardSection className="space-y-4">
        <fieldset className="space-y-4">
          <legend className="text-base font-semibold text-ink">
            Ejemplos de estilo propio (opcional, anonimizados)
          </legend>
          <p className="text-xs text-ink-muted">
            Pegá 1 o 2 informes modelo tuyos (sin nombres reales) para que la IA imite tu manera de
            redactar, tu vocabulario y cómo planteás las conclusiones y orientaciones.
          </p>

          {[0, 1].map((idx) => (
            <TextAreaField
              key={idx}
              label={`Ejemplo de estilo #${idx + 1}`}
              rows={5}
              value={profile.style_examples[idx] ?? ""}
              onChange={(e) => updateExample(idx, e.target.value)}
              placeholder="Pegá acá un informe modelo (por ejemplo, reemplazando el nombre del niño por [PACIENTE])..."
              textareaClassName="text-xs"
            />
          ))}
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
