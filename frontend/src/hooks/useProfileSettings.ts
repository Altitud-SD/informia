"use client";

import { useEffect, useState } from "react";
import { profilesService } from "@/services/profilesService";
import { formatErrorMessage } from "@/utils/errorMessages";
import {
  getIncludeSignatureDataPreference,
  getStyleFilesMetadata,
  inferDocumentKind,
  normalizeStyleExamplesByType,
  saveStyleFileMetadata,
  setIncludeSignatureDataPreference,
  type StyleFileMetadata,
} from "@/utils/profilePreferences";
import type { ProfessionalProfile, ReportType, StyleExamplesByType } from "@/types";

const MAX_STYLE_EXAMPLES = 3;

export function useProfileSettings(initialProfile: ProfessionalProfile) {
  const [styleExamplesByType, setStyleExamplesByType] = useState<StyleExamplesByType>(() =>
    normalizeStyleExamplesByType(initialProfile.style_examples, MAX_STYLE_EXAMPLES)
  );
  const [activeStyleTab, setActiveStyleTab] = useState<ReportType>("tests");
  const [profile, setProfile] = useState<ProfessionalProfile>(() => ({
    ...initialProfile,
    style_examples: normalizeStyleExamplesByType(initialProfile.style_examples, MAX_STYLE_EXAMPLES),
  }));
  const [includeSignatureData, setIncludeSignatureData] = useState(true);
  const [styleFilesMetaByType, setStyleFilesMetaByType] = useState<
    Record<ReportType, Record<number, StyleFileMetadata>>
  >({
    tests: {},
    evolutive: {},
  });
  const [saving, setSaving] = useState(false);
  const [savedOk, setSavedOk] = useState(false);
  const [uploadingSignature, setUploadingSignature] = useState(false);
  const [extractingKey, setExtractingKey] = useState<string | null>(null);
  const [extractionNotice, setExtractionNotice] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    setIncludeSignatureData(getIncludeSignatureDataPreference(initialProfile.id));
    setStyleFilesMetaByType({
      tests: getStyleFilesMetadata(initialProfile.id, "tests"),
      evolutive: getStyleFilesMetadata(initialProfile.id, "evolutive"),
    });
  }, [initialProfile.id]);

  function updateField<K extends keyof ProfessionalProfile>(
    field: K,
    value: ProfessionalProfile[K]
  ) {
    setProfile((prev) => ({ ...prev, [field]: value }));
  }

  function updateExample(reportType: ReportType, index: number, value: string) {
    setStyleExamplesByType((prev) => {
      const updatedList = [...prev[reportType]];
      updatedList[index] = value;
      const nextByType: StyleExamplesByType = {
        ...prev,
        [reportType]: updatedList,
      };
      setProfile((prevProfile) => ({ ...prevProfile, style_examples: nextByType }));
      return nextByType;
    });
  }

  function toggleIncludeSignatureData(nextValue: boolean) {
    setIncludeSignatureData(nextValue);
    setIncludeSignatureDataPreference(profile.id, nextValue);
  }

  function removeExample(reportType: ReportType, index: number) {
    updateExample(reportType, index, "");
    const updatedMeta = saveStyleFileMetadata(profile.id, reportType, index, null);
    setStyleFilesMetaByType((prev) => ({ ...prev, [reportType]: { ...updatedMeta } }));
    setExtractionNotice(null);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSavedOk(false);
    setErrorMessage(null);
    try {
      setIncludeSignatureDataPreference(profile.id, includeSignatureData);
      await profilesService.saveProfile({
        ...profile,
        style_examples: styleExamplesByType,
      });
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

  async function handleStyleFileUpload(
    reportType: ReportType,
    index: number,
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;

    const slotKey = `${reportType}-${index}`;
    setExtractingKey(slotKey);
    setSavedOk(false);
    setErrorMessage(null);
    setExtractionNotice(null);

    try {
      const result = await profilesService.extractStyleExample(file);
      updateExample(reportType, index, result.extracted_text);
      const updatedMeta = saveStyleFileMetadata(profile.id, reportType, index, {
        filename: result.filename || file.name,
        kind: inferDocumentKind(file.name),
      });
      setStyleFilesMetaByType((prev) => ({ ...prev, [reportType]: { ...updatedMeta } }));
      const typeLabel = reportType === "evolutive" ? "informe evolutivo" : "informe de tests";
      setExtractionNotice(
        `Archivo "${result.filename || file.name}" cargado en el ejemplo #${index + 1} de ${typeLabel}. Tocá "Guardar perfil" para confirmar.`
      );
    } catch (err) {
      setErrorMessage(formatErrorMessage(err, "No se pudo procesar el archivo."));
    } finally {
      input.value = "";
      setExtractingKey(null);
    }
  }

  return {
    profile,
    activeStyleTab,
    setActiveStyleTab,
    styleExamplesByType,
    styleFilesMetaByType,
    includeSignatureData,
    saving,
    savedOk,
    uploadingSignature,
    extractingKey,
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
