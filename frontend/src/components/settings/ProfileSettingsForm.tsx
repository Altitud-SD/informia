"use client";

import { useState } from "react";
import { Check, Upload } from "lucide-react";
import { profilesService } from "@/services/profilesService";
import type { ProfessionalProfile } from "@/types";

export function ProfileSettingsForm({ initialProfile }: { initialProfile: ProfessionalProfile }) {
  const [profile, setProfile] = useState<ProfessionalProfile>({
    ...initialProfile,
    style_examples: initialProfile.style_examples?.length ? initialProfile.style_examples : ["", ""],
  });
  const [saving, setSaving] = useState(false);
  const [savedOk, setSavedOk] = useState(false);
  const [uploadingSig, setUploadingSig] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSavedOk(false);
    setErrorMsg(null);
    try {
      await profilesService.saveProfile(profile);
      setSavedOk(true);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "No se pudo guardar el perfil.");
    } finally {
      setSaving(false);
    }
  }

  async function handleSignatureUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingSig(true);
    setErrorMsg(null);
    try {
      const path = await profilesService.uploadSignature(profile.id, file);
      setProfile((prev) => ({ ...prev, signature_path: path }));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Error al subir la firma.");
    } finally {
      setUploadingSig(false);
    }
  }

  function updateExample(index: number, value: string) {
    const next = [...profile.style_examples];
    next[index] = value;
    setProfile((prev) => ({ ...prev, style_examples: next }));
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Perfil Profesional y Estilo de Redacción</h1>
        <p className="text-sm text-slate-500">
          Estos datos aparecen en el membrete y firma del Word, y tus ejemplos guían el tono de Gemini.
        </p>
      </div>

      <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="font-semibold text-slate-900">Datos del membrete y firma</h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-slate-700">Nombre completo</label>
            <input
              type="text"
              value={profile.full_name}
              onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
              placeholder="Lic. Claudia Fontana"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Título</label>
            <input
              type="text"
              value={profile.title}
              onChange={(e) => setProfile({ ...profile, title: e.target.value })}
              placeholder="Lic. en Psicopedagogía"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Matrículas</label>
            <input
              type="text"
              value={profile.license_info}
              onChange={(e) => setProfile({ ...profile, license_info: e.target.value })}
              placeholder="M.N. 202946 / M.P. 175718"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Consultorio / Dirección</label>
            <input
              type="text"
              value={profile.clinic_header}
              onChange={(e) => setProfile({ ...profile, clinic_header: e.target.value })}
              placeholder="Consultorios Pellegrini — Pellegrini 889"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Email de contacto</label>
            <input
              type="email"
              value={profile.contact_email}
              onChange={(e) => setProfile({ ...profile, contact_email: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Teléfono / Celular</label>
            <input
              type="text"
              value={profile.phone}
              onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="pt-2">
          <label className="block text-xs font-medium text-slate-700">Imagen de firma digital (PNG/JPG opcional)</label>
          <div className="mt-1.5 flex items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100">
              <Upload className="h-4 w-4" />
              {uploadingSig ? "Subiendo..." : "Subir firma"}
              <input type="file" accept="image/*" onChange={handleSignatureUpload} className="hidden" />
            </label>
            {profile.signature_path && (
              <span className="text-xs text-emerald-700">Firma cargada ({profile.signature_path})</span>
            )}
          </div>
        </div>
      </section>

      <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div>
          <h2 className="font-semibold text-slate-900">Ejemplos de estilo propio (opcional, anonimizados)</h2>
          <p className="text-xs text-slate-500">
            Pegá 1 o 2 informes modelo tuyos (sin nombres reales) para que Gemini imite tu manera de redactar,
            tu vocabulario y cómo planteás las conclusiones y orientaciones.
          </p>
        </div>

        {[0, 1].map((idx) => (
          <div key={idx}>
            <label className="block text-xs font-medium text-slate-700">Ejemplo de estilo #{idx + 1}</label>
            <textarea
              rows={5}
              value={profile.style_examples[idx] ?? ""}
              onChange={(e) => updateExample(idx, e.target.value)}
              placeholder="Pegá acá un informe modelo (por ejemplo, reemplazando el nombre del niño por [PACIENTE])..."
              className="mt-1 w-full rounded-lg border border-slate-300 p-3 text-xs leading-relaxed focus:border-brand-600 focus:outline-none"
            />
          </div>
        ))}
      </section>

      {errorMsg && <p className="rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700">{errorMsg}</p>}
      {savedOk && (
        <p className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-4 py-2 text-sm text-emerald-700">
          <Check className="h-4 w-4" /> Perfil guardado correctamente.
        </p>
      )}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-800 disabled:opacity-50"
        >
          {saving ? "Guardando..." : "Guardar perfil"}
        </button>
      </div>
    </form>
  );
}
