"use client";

import { useState } from "react";
import { profilesService } from "@/services/profilesService";
import { formatErrorMessage } from "@/utils/errorMessages";
import type { ProfessionalProfile } from "@/types";

export function useProfileSettings(initialProfile: ProfessionalProfile) {
  const [profile, setProfile] = useState<ProfessionalProfile>({
    ...initialProfile,
    style_examples: initialProfile.style_examples?.length
      ? initialProfile.style_examples
      : ["", ""],
  });
  const [saving, setSaving] = useState(false);
  const [savedOk, setSavedOk] = useState(false);
  const [uploadingSignature, setUploadingSignature] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  function updateField<K extends keyof ProfessionalProfile>(
    field: K,
    value: ProfessionalProfile[K]
  ) {
    setProfile((prev) => ({ ...prev, [field]: value }));
  }

  function updateExample(index: number, value: string) {
    setProfile((prev) => {
      const next = [...prev.style_examples];
      next[index] = value;
      return { ...prev, style_examples: next };
    });
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSavedOk(false);
    setErrorMessage(null);
    try {
      await profilesService.saveProfile(profile);
      setSavedOk(true);
    } catch (err) {
      setErrorMessage(formatErrorMessage(err, "No se pudo guardar el perfil."));
    } finally {
      setSaving(false);
    }
  }

  async function handleSignatureUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingSignature(true);
    setErrorMessage(null);
    try {
      const path = await profilesService.uploadSignature(profile.id, file);
      setProfile((prev) => ({ ...prev, signature_path: path }));
    } catch (err) {
      setErrorMessage(formatErrorMessage(err, "Error al subir la firma."));
    } finally {
      setUploadingSignature(false);
    }
  }

  return {
    profile,
    saving,
    savedOk,
    uploadingSignature,
    errorMessage,
    updateField,
    updateExample,
    handleSave,
    handleSignatureUpload,
  };
}
