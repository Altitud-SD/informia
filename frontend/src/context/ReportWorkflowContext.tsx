"use client";

import { createContext, useCallback, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { DEFAULT_CLINICAL_PERCEPTION } from "@/constants/clinical";
import { useTestCatalog } from "@/hooks/useTestCatalog";
import { patientsService } from "@/services/patientsService";
import { profilesService } from "@/services/profilesService";
import { reportsService } from "@/services/reportsService";
import { formatErrorMessage } from "@/utils/errorMessages";
import { triggerBrowserDownload } from "@/utils/fileDownload";
import { saveGeneralClinic } from "@/utils/clinicDirectory";
import {
  buildGoogleDocsReportPayload,
  copyHtmlReportToClipboard,
  fetchImageAsDataUrl,
} from "@/utils/googleDocsClipboard";
import { extractPatientDni } from "@/utils/patientDni";
import { getIncludeSignatureDataPreference } from "@/utils/profilePreferences";
import type {
  AnonymizedOverrides,
  ClinicalPerception,
  GeneratedSection,
  Patient,
  PreviewAnonymizedResponse,
  Report,
  ReportGenerationMode,
  ReportTestResult,
  ReportWorkflowStep,
} from "@/types";

export interface WorkspaceFeedback {
  variant: "info" | "success" | "error";
  text: string;
}

export interface ReportWorkflowContextValue {
  userId: string;
  patient: Patient;
  report: Report;
  testResults: ReportTestResult[];
  step: ReportWorkflowStep;
  saving: boolean;
  computing: boolean;
  previewingPrivacy: boolean;
  generating: boolean;
  exporting: boolean;
  copyingForGoogleDocs: boolean;
  exportingAndDeleting: boolean;
  regeneratingSectionKey: string | null;
  anonymizedPreview: PreviewAnonymizedResponse | null;
  feedback: WorkspaceFeedback | null;
  clearFeedback: () => void;
  clearAnonymizedPreview: () => void;
  setStep: (step: ReportWorkflowStep) => void;
  updateReportField: <K extends keyof Report>(field: K, value: Report[K]) => void;
  updatePerception: <K extends keyof ClinicalPerception>(
    field: K,
    value: ClinicalPerception[K]
  ) => void;
  toggleReferral: (item: string) => void;
  updateSection: (index: number, content: string) => void;
  addTest: (templateCode: string) => Promise<void>;
  updateTest: (updated: ReportTestResult) => void;
  deleteTest: (testResultId: string) => Promise<void>;
  saveAll: (showToast?: boolean) => Promise<boolean>;
  computeScores: () => Promise<void>;
  requestAiPreview: () => Promise<void>;
  generateWithAI: (
    mode?: ReportGenerationMode,
    anonymizedOverrides?: AnonymizedOverrides
  ) => Promise<void>;
  regenerateSection: (sectionKey: string, instruction: string) => Promise<void>;
  exportDocx: () => Promise<void>;
  copyForGoogleDocs: () => Promise<void>;
  exportDocxAndDelete: () => Promise<void>;
}

export const ReportWorkflowContext = createContext<ReportWorkflowContextValue | undefined>(
  undefined
);

function normalizeInitialReport(initialReport: Report): Report {
  const perception = initialReport.clinical_perception || {};
  return {
    ...initialReport,
    clinical_perception: {
      ...DEFAULT_CLINICAL_PERCEPTION,
      ...perception,
      diagnostic_codes: perception.diagnostic_codes ?? [],
      referrals: perception.referrals ?? [],
    },
    generated_sections: initialReport.generated_sections ?? [],
  };
}

export function ReportWorkflowProvider({
  userId,
  initialReport,
  patient,
  initialTestResults,
  children,
}: {
  userId: string;
  initialReport: Report;
  patient: Patient;
  initialTestResults: ReportTestResult[];
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { getByCode } = useTestCatalog();
  const [report, setReport] = useState<Report>(() => normalizeInitialReport(initialReport));
  const [testResults, setTestResults] = useState<ReportTestResult[]>(initialTestResults);
  const [step, setStep] = useState<ReportWorkflowStep>(() => {
    if (!initialReport.generated_sections?.length) return 1;
    return initialReport.clinical_perception?.report_type === "evolutive" ? 3 : 4;
  });
  const [saving, setSaving] = useState(false);
  const [computing, setComputing] = useState(false);
  const [previewingPrivacy, setPreviewingPrivacy] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [copyingForGoogleDocs, setCopyingForGoogleDocs] = useState(false);
  const [exportingAndDeleting, setExportingAndDeleting] = useState(false);
  const [regeneratingSectionKey, setRegeneratingSectionKey] = useState<string | null>(null);
  const [anonymizedPreview, setAnonymizedPreview] = useState<PreviewAnonymizedResponse | null>(null);
  const [feedback, setFeedback] = useState<WorkspaceFeedback | null>(null);
  const editVersionRef = useRef(0);
  const savedVersionRef = useRef(0);

  const clearFeedback = useCallback(() => setFeedback(null), []);
  const clearAnonymizedPreview = useCallback(() => setAnonymizedPreview(null), []);

  const updateReportField = useCallback(<K extends keyof Report>(field: K, value: Report[K]) => {
    editVersionRef.current += 1;
    setReport((prev) => ({ ...prev, [field]: value }));
  }, []);

  const updatePerception = useCallback(
    <K extends keyof ClinicalPerception>(field: K, value: ClinicalPerception[K]) => {
      editVersionRef.current += 1;
      setReport((prev) => ({
        ...prev,
        clinical_perception: {
          ...prev.clinical_perception,
          [field]: value,
        },
      }));
    },
    []
  );

  const toggleReferral = useCallback((item: string) => {
    editVersionRef.current += 1;
    setReport((prev) => {
      const current = prev.clinical_perception.referrals;
      const next = current.includes(item)
        ? current.filter((existing) => existing !== item)
        : [...current, item];
      return {
        ...prev,
        clinical_perception: {
          ...prev.clinical_perception,
          referrals: next,
        },
      };
    });
  }, []);

  const updateSection = useCallback((index: number, content: string) => {
    editVersionRef.current += 1;
    setReport((prev) => {
      const sections: GeneratedSection[] = [...prev.generated_sections];
      sections[index] = { ...sections[index], content };
      return { ...prev, generated_sections: sections };
    });
  }, []);

  const saveAll = useCallback(
    async (showToast = true): Promise<boolean> => {
      const versionToSave = editVersionRef.current;
      if (!showToast && versionToSave === savedVersionRef.current) {
        return true;
      }

      setSaving(true);
      if (showToast) {
        setFeedback(null);
      }
      try {
        await reportsService.saveReportAndTests(
          report.id,
          {
            status: report.status,
            report_title: report.report_title,
            evaluation_date: report.evaluation_date,
            education_snapshot: report.education_snapshot,
            referral_source: report.referral_source,
            reason_for_consultation: report.reason_for_consultation,
            attitude_during_eval: report.attitude_during_eval,
            clinical_perception: report.clinical_perception,
            generated_sections: report.generated_sections,
          },
          testResults
        );
        savedVersionRef.current = Math.max(savedVersionRef.current, versionToSave);
        const clinicName = report.clinical_perception.clinic_name?.trim() ?? "";
        if (clinicName) {
          void saveGeneralClinic(clinicName, report.clinical_perception.clinic_address ?? "");
        }
        const currentDni = (report.clinical_perception.patient_dni ?? "").trim();
        if (currentDni && currentDni !== extractPatientDni(patient.notes)) {
          void patientsService
            .updatePatientDni(patient.id, currentDni, patient.notes)
            .catch(() => undefined);
        }
        if (showToast) {
          setFeedback({ variant: "success", text: "Cambios guardados." });
        }
        return true;
      } catch (err) {
        setFeedback({
          variant: "error",
          text: formatErrorMessage(err, "No se pudieron guardar los cambios."),
        });
        return false;
      } finally {
        setSaving(false);
      }
    },
    [report, testResults, userId]
  );

  const addTest = useCallback(
    async (templateCode: string) => {
      const template = getByCode(templateCode);
      try {
        const created = await reportsService.addTestResult({
          owner_id: userId,
          report_id: report.id,
          template_code: templateCode,
          variant: template?.variants?.[0] ?? null,
          display_order: testResults.length,
          raw_scores: {},
          behavioral_observation: "",
        });
        setTestResults((prev) => [...prev, created]);
      } catch (err) {
        setFeedback({
          variant: "error",
          text: formatErrorMessage(err, "No se pudo agregar el test."),
        });
      }
    },
    [getByCode, report.id, testResults.length, userId]
  );

  const updateTest = useCallback((updated: ReportTestResult) => {
    editVersionRef.current += 1;
    setTestResults((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item))
    );
  }, []);

  const deleteTest = useCallback(async (testResultId: string) => {
    try {
      await reportsService.deleteTestResult(testResultId);
      setTestResults((prev) => prev.filter((item) => item.id !== testResultId));
    } catch (err) {
      setFeedback({
        variant: "error",
        text: formatErrorMessage(err, "No se pudo quitar el test."),
      });
    }
  }, []);

  const computeScores = useCallback(async () => {
    const saved = await saveAll(false);
    if (!saved) return;

    setComputing(true);
    setFeedback({
      variant: "info",
      text: "Calculando baremos, rangos y gráficos...",
    });
    try {
      const data = await reportsService.computeReport(report.id);
      setReport((prev) => ({
        ...prev,
        age_at_evaluation: data.age_at_evaluation,
      }));
      setTestResults(data.test_results);
      setFeedback({
        variant: "success",
        text: "Baremos y análisis calculados correctamente.",
      });
    } catch (err) {
      setFeedback({
        variant: "error",
        text: formatErrorMessage(err, "No se pudieron calcular los baremos."),
      });
    } finally {
      setComputing(false);
    }
  }, [report.id, saveAll]);

  const requestAiPreview = useCallback(async () => {
    const saved = await saveAll(false);
    if (!saved) return;

    setPreviewingPrivacy(true);
    setFeedback(null);
    try {
      const preview = await reportsService.previewAnonymized(report.id);
      setAnonymizedPreview(preview);
    } catch (err) {
      setFeedback({
        variant: "error",
        text: formatErrorMessage(
          err,
          "No se pudo preparar la vista previa antes de generar el borrador."
        ),
      });
    } finally {
      setPreviewingPrivacy(false);
    }
  }, [report.id, saveAll]);

  const generateWithAI = useCallback(
    async (
      mode: ReportGenerationMode = "ai_assisted",
      anonymizedOverrides?: AnonymizedOverrides
    ) => {
      const saved = await saveAll(false);
      if (!saved) return;

      setGenerating(true);
      setFeedback({
        variant: "info",
        text:
          mode === "template_from_references"
            ? "Armando el borrador con tus plantillas de referencia..."
            : "Redactando el borrador del informe...",
      });
      try {
        const data = await reportsService.generateReport(
          report.id,
          mode,
          anonymizedOverrides
        );
        setAnonymizedPreview(null);
        setReport((prev) => ({
          ...prev,
          age_at_evaluation: data.age_at_evaluation,
          generated_sections: data.sections,
          status: data.status,
        }));
        setStep(report.clinical_perception.report_type === "evolutive" ? 3 : 4);
        setFeedback({
          variant: "success",
          text:
            mode === "template_from_references"
              ? "Borrador armado con tus plantillas. Podés revisar y editar cada sección antes de descargar el Word."
              : "Borrador listo. Podés revisar y editar cada sección antes de descargar el Word.",
        });
      } catch (err) {
        setFeedback({
          variant: "error",
          text: formatErrorMessage(err, "No se pudo redactar el borrador. Intentá nuevamente."),
        });
      } finally {
        setGenerating(false);
      }
    },
    [report.clinical_perception.report_type, report.id, saveAll]
  );

  const regenerateSection = useCallback(
    async (sectionKey: string, instruction: string) => {
      const saved = await saveAll(false);
      if (!saved) return;

      setRegeneratingSectionKey(sectionKey);
      setFeedback(null);
      try {
        const data = await reportsService.regenerateSection(report.id, {
          section_key: sectionKey,
          instruction,
        });
        setReport((prev) => ({ ...prev, generated_sections: data.sections }));
        setFeedback({ variant: "success", text: "Sección actualizada." });
      } catch (err) {
        setFeedback({
          variant: "error",
          text: formatErrorMessage(err, "Error al regenerar la sección."),
        });
      } finally {
        setRegeneratingSectionKey(null);
      }
    },
    [report.clinical_perception.report_type, report.id, saveAll]
  );

  const exportDocx = useCallback(async () => {
    const saved = await saveAll(false);
    if (!saved) return;

    setExporting(true);
    setFeedback({ variant: "info", text: "Preparando archivo Word..." });
    try {
      const fallbackFilename = `Informe_${patient.full_name.replace(/\s+/g, "_")}.docx`;
      const includeSignatureData = getIncludeSignatureDataPreference(userId);
      const exported = await reportsService.exportDocx(
        report.id,
        fallbackFilename,
        includeSignatureData
      );
      triggerBrowserDownload(exported.blob, exported.filename);
      setFeedback({
        variant: "success",
        text: "Cambios guardados y Word descargado correctamente.",
      });
    } catch (err) {
      setFeedback({
        variant: "error",
        text: formatErrorMessage(err, "No se pudo exportar el Word."),
      });
    } finally {
      setExporting(false);
    }
  }, [patient.full_name, report.id, saveAll, userId]);

  const copyForGoogleDocs = useCallback(async () => {
    setCopyingForGoogleDocs(true);
    try {
      await saveAll(false);
      const profile = await profilesService.getProfile(userId);
      const includeSignatureData = getIncludeSignatureDataPreference(userId);
      const signedSigUrl = profile?.signature_path
        ? await profilesService.getSignatureSignedUrl(profile.signature_path)
        : null;
      const signatureImageUrl = await fetchImageAsDataUrl(signedSigUrl);

      const payload = buildGoogleDocsReportPayload({
        report,
        patient,
        testResults,
        profile,
        includeSignatureData,
        signatureImageUrl,
        getTemplateByCode: getByCode,
      });
      await copyHtmlReportToClipboard(payload);
      setFeedback({
        variant: "success",
        text: "Informe copiado para Google Docs (con encabezado y formato). Abrí un documento y pegalo con Ctrl + V.",
      });
    } catch (err) {
      setFeedback({
        variant: "error",
        text: formatErrorMessage(err, "No se pudo copiar el informe al portapapeles."),
      });
    } finally {
      setCopyingForGoogleDocs(false);
    }
  }, [getByCode, patient, report, saveAll, testResults, userId]);

  const exportDocxAndDelete = useCallback(async () => {
    const saved = await saveAll(false);
    if (!saved) return;

    setExportingAndDeleting(true);
    setFeedback({ variant: "info", text: "Preparando archivo Word y eliminando copia de la nube..." });
    try {
      const fallbackFilename = `Informe_${patient.full_name.replace(/\s+/g, "_")}.docx`;
      const includeSignatureData = getIncludeSignatureDataPreference(userId);
      const exported = await reportsService.exportDocx(
        report.id,
        fallbackFilename,
        includeSignatureData
      );
      triggerBrowserDownload(exported.blob, exported.filename);
      await reportsService.deleteReport(report.id);
      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      setFeedback({
        variant: "error",
        text: formatErrorMessage(
          err,
          "No se pudo completar la descarga y eliminación del informe."
        ),
      });
      setExportingAndDeleting(false);
    }
  }, [patient.full_name, report.id, router, saveAll, userId]);

  const value = useMemo<ReportWorkflowContextValue>(
    () => ({
      userId,
      patient,
      report,
      testResults,
      step,
      saving,
      computing,
      previewingPrivacy,
      generating,
      exporting,
      copyingForGoogleDocs,
      exportingAndDeleting,
      regeneratingSectionKey,
      anonymizedPreview,
      feedback,
      clearFeedback,
      clearAnonymizedPreview,
      setStep,
      updateReportField,
      updatePerception,
      toggleReferral,
      updateSection,
      addTest,
      updateTest,
      deleteTest,
      saveAll,
      computeScores,
      requestAiPreview,
      generateWithAI,
      regenerateSection,
      exportDocx,
      copyForGoogleDocs,
      exportDocxAndDelete,
    }),
    [
      userId,
      patient,
      report,
      testResults,
      step,
      saving,
      computing,
      previewingPrivacy,
      generating,
      exporting,
      copyingForGoogleDocs,
      exportingAndDeleting,
      regeneratingSectionKey,
      anonymizedPreview,
      feedback,
      clearFeedback,
      clearAnonymizedPreview,
      updateReportField,
      updatePerception,
      toggleReferral,
      updateSection,
      addTest,
      updateTest,
      deleteTest,
      saveAll,
      computeScores,
      requestAiPreview,
      generateWithAI,
      regenerateSection,
      exportDocx,
      copyForGoogleDocs,
      exportDocxAndDelete,
    ]
  );

  return (
    <ReportWorkflowContext.Provider value={value}>{children}</ReportWorkflowContext.Provider>
  );
}
