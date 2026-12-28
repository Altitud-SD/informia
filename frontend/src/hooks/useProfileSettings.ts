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
import { formatPersonNamePart, splitFullName } from "@/utils/textFormatting";
import type { ProfessionalProfile, ReportType, StyleExamplesByType } from "@/types";

const MAX_STYLE_EXAMPLES = 3;

export function useProfileSettings(initialProfile: ProfessionalProfile) {
  const [styleExamplesByType, setStyleExamplesByType] = useState<StyleExamplesByType>(() =>
    normalizeStyleExamplesByType(initialProfile.style_examples, MAX_STYLE_EXAMPLES)
  );
  const [activeStyleTab, setActiveStyleTab] = useState<ReportType>("tests");
  const initialSplit = splitFullName(initialProfile.full_name);
  const [firstName, setFirstName] = useState(initialSplit.firstName);
  const [lastName, setLastName] = useState(initialSplit.lastName);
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
  const [signaturePreviewUrl, setSignaturePreviewUrl] = useState<string | null>(null);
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

  useEffect(() => {
    let active = true;
    const sigPath = initialProfile.signature_path;
    if (!sigPath) {
      setSignaturePreviewUrl(null);
      return;
    }
    void profilesService.getSignatureSignedUrl(sigPath).then((url) => {
      if (active && url) {
        setSignaturePreviewUrl(url);
      }
    });
    return () => {
      active = false;
    };
  }, [initialProfile.signature_path]);

  function updateField<K extends keyof ProfessionalProfile>(
    field: K,
    value: ProfessionalProfile[K]
  ) {
    setProfile((prev) => ({ ...prev, [field]: value }));
  }

  function updateNameParts(nextFirst: string, nextLast: string) {
    const formattedFirst = formatPersonNamePart(nextFirst);
    const formattedLast = formatPersonNamePart(nextLast);
    setFirstName(formattedFirst);
    setLastName(formattedLast);
    const combined = [formattedFirst.trim(), formattedLast.trim()].filter(Boolean).join(" ");
    setProfile((prev) => ({ ...prev, full_name: combined }));
  }

  function updateFirstName(value: string) {
    updateNameParts(value, lastName);
  }

  function updateLastName(value: string) {
    updateNameParts(firstName, value);
  }

  function updateExample(reportType: ReportType, index: number, value: string) {
    setSavedOk(false);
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
      const formattedFirst = formatPersonNamePart(firstName).trim();
      const formattedLast = formatPersonNamePart(lastName).trim();
      const combinedFullName = [formattedFirst, formattedLast].filter(Boolean).join(" ");
      setIncludeSignatureDataPreference(profile.id, includeSignatureData);
      await profilesService.saveProfile({
        ...profile,
        full_name: combinedFullName,
        style_examples: styleExamplesByType,
      });
      setProfile((prev) => ({ ...prev, full_name: combinedFullName }));
      setSavedOk(true);
    } catch (err) {
      setErrorMessage(formatErrorMessage(err, "No se pudo guardar el perfil."));
    } finally {
      setSaving(false);
    }
  }

  async function handleSignatureUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;
    setUploadingSignature(true);
    setErrorMessage(null);
    const localPreviewUrl = URL.createObjectURL(file);
    try {
      const path = await profilesService.uploadSignature(profile.id, file);
      setProfile((prev) => ({ ...prev, signature_path: path }));
      setSignaturePreviewUrl(localPreviewUrl);
    } catch (err) {
      URL.revokeObjectURL(localPreviewUrl);
      setErrorMessage(
        formatErrorMessage(err, "No se pudo subir la imagen de la firma. Intentá nuevamente.")
      );
    } finally {
      input.value = "";
      setUploadingSignature(false);
    }
  }

  async function handleRemoveSignature() {
    setUploadingSignature(true);
    setErrorMessage(null);
    try {
      await profilesService.removeSignature(profile.id, profile.signature_path);
      setProfile((prev) => ({ ...prev, signature_path: null }));
      setSignaturePreviewUrl(null);
    } catch (err) {
      setErrorMessage(formatErrorMessage(err, "No se pudo quitar la firma."));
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
    clearExtractionNotice: () => setExtractionNotice(null),
    updateField,
    updateExample,
    toggleIncludeSignatureData,
    removeExample,
    handleSave,
    handleSignatureUpload,
    handleRemoveSignature,
    handleStyleFileUpload,
  };
}
