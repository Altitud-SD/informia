"use client";

import { useEffect, useState } from "react";
import { profilesService } from "@/services/profilesService";
import { formatErrorMessage } from "@/utils/errorMessages";
import {
  getIncludeSignatureDataPreference,
  getStyleFilesMetadata,
  inferDocumentKind,
  saveStyleFileMetadata,
  setIncludeSignatureDataPreference,
  type StyleFileMetadata,
} from "@/utils/profilePreferences";
import type { ProfessionalProfile } from "@/types";

const MAX_STYLE_EXAMPLES = 3;

function normalizeStyleSlots(existing: string[] | undefined): string[] {
  const padded = [...(existing ?? [])];
  while (padded.length < MAX_STYLE_EXAMPLES) {
    padded.push("");
  }
  return padded.slice(0, MAX_STYLE_EXAMPLES);
}

export function useProfileSettings(initialProfile: ProfessionalProfile) {
  const [profile, setProfile] = useState<ProfessionalProfile>({
    ...initialProfile,
    style_examples: normalizeStyleSlots(initialProfile.style_examples),
  });
  const [includeSignatureData, setIncludeSignatureData] = useState(true);
  const [styleFilesMeta, setStyleFilesMeta] = useState<Record<number, StyleFileMetadata>>({});
  const [saving, setSaving] = useState(false);
  const [savedOk, setSavedOk] = useState(false);
  const [uploadingSignature, setUploadingSignature] = useState(false);
  const [extractingIndex, setExtractingIndex] = useState<number | null>(null);
  const [extractionNotice, setExtractionNotice] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    setIncludeSignatureData(getIncludeSignatureDataPreference(initialProfile.id));
    setStyleFilesMeta(getStyleFilesMetadata(initialProfile.id));
  }, [initialProfile.id]);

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

  function toggleIncludeSignatureData(nextValue: boolean) {
    setIncludeSignatureData(nextValue);
    setIncludeSignatureDataPreference(profile.id, nextValue);
  }

  function removeExample(index: number) {
    updateExample(index, "");
    const updatedMeta = saveStyleFileMetadata(profile.id, index, null);
    setStyleFilesMeta({ ...updatedMeta });
    setExtractionNotice(null);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSavedOk(false);
    setErrorMessage(null);
    try {
      setIncludeSignatureDataPreference(profile.id, includeSignatureData);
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
      setErrorMessage(
        formatErrorMessage(err, "No se pudo subir la imagen de la firma. Intentá nuevamente.")
      );
    } finally {
      setUploadingSignature(false);
    }
  }

  async function handleStyleFileUpload(index: number, e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;

    setExtractingIndex(index);
    setSavedOk(false);
    setErrorMessage(null);
    setExtractionNotice(null);

    try {
      const result = await profilesService.extractStyleExample(file);
      updateExample(index, result.extracted_text);
      const updatedMeta = saveStyleFileMetadata(profile.id, index, {
        filename: result.filename || file.name,
        kind: inferDocumentKind(file.name),
      });
      setStyleFilesMeta({ ...updatedMeta });
      setExtractionNotice(
        `Archivo "${result.filename || file.name}" cargado en el ejemplo #${index + 1}. Tocá "Guardar perfil" para confirmar.`
      );
    } catch (err) {
      setErrorMessage(formatErrorMessage(err, "No se pudo procesar el archivo."));
    } finally {
      input.value = "";
      setExtractingIndex(null);
    }
  }

  return {
    profile,
    includeSignatureData,
    styleFilesMeta,
    saving,
    savedOk,
    uploadingSignature,
    extractingIndex,
    extractionNotice,
    errorMessage,
    clearExtractionNotice: () => setExtractionNotice(null),
    updateField,
    toggleIncludeSignatureData,
    removeExample,
    handleSave,
    handleSignatureUpload,
    handleStyleFileUpload,
  };
}
