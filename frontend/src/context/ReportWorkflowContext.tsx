"use client";

import { createContext, useCallback, useMemo, useState } from "react";
import { DEFAULT_CLINICAL_PERCEPTION } from "@/constants/clinical";
import { useTestCatalog } from "@/hooks/useTestCatalog";
import { reportsService } from "@/services/reportsService";
import { formatErrorMessage } from "@/utils/errorMessages";
import { triggerBrowserDownload } from "@/utils/fileDownload";
import { rememberClinic } from "@/utils/clinicDirectory";
import { getIncludeSignatureDataPreference } from "@/utils/profilePreferences";
import type {
  ClinicalPerception,
  GeneratedSection,
  Patient,
  Report,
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
  generating: boolean;
  exporting: boolean;
  regeneratingSectionKey: string | null;
  feedback: WorkspaceFeedback | null;
  clearFeedback: () => void;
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
  generateWithAI: () => Promise<void>;
  regenerateSection: (sectionKey: string, instruction: string) => Promise<void>;
  exportDocx: () => Promise<void>;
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
  const { getByCode } = useTestCatalog();
  const [report, setReport] = useState<Report>(() => normalizeInitialReport(initialReport));
  const [testResults, setTestResults] = useState<ReportTestResult[]>(initialTestResults);
  const [step, setStep] = useState<ReportWorkflowStep>(
    initialReport.generated_sections?.length ? 4 : 1
  );
  const [saving, setSaving] = useState(false);
  const [computing, setComputing] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [regeneratingSectionKey, setRegeneratingSectionKey] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<WorkspaceFeedback | null>(null);

  const clearFeedback = useCallback(() => setFeedback(null), []);

  const updateReportField = useCallback(<K extends keyof Report>(field: K, value: Report[K]) => {
    setReport((prev) => ({ ...prev, [field]: value }));
  }, []);

  const updatePerception = useCallback(
    <K extends keyof ClinicalPerception>(field: K, value: ClinicalPerception[K]) => {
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
    setReport((prev) => {
      const sections: GeneratedSection[] = [...prev.generated_sections];
      sections[index] = { ...sections[index], content };
      return { ...prev, generated_sections: sections };
    });
  }, []);

  const saveAll = useCallback(
    async (showToast = true): Promise<boolean> => {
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
        const clinicName = report.clinical_perception.clinic_name?.trim() ?? "";
        if (clinicName) {
          rememberClinic(userId, clinicName, report.clinical_perception.clinic_address ?? "");
        }
        if (showToast) {
          setFeedback({ variant: "success", text: "Cambios guardados en Supabase." });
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
    [report, testResults]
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

  const generateWithAI = useCallback(async () => {
    const saved = await saveAll(false);
    if (!saved) return;

    setGenerating(true);
    setFeedback({
      variant: "info",
      text: "Anonimizando datos y redactando el informe con IA...",
    });
    try {
      const data = await reportsService.generateReport(report.id);
      setReport((prev) => ({
        ...prev,
        age_at_evaluation: data.age_at_evaluation,
        generated_sections: data.sections,
        status: data.status,
      }));
      setStep(4);
      setFeedback({
        variant: "success",
        text: "Borrador generado. Revisá y editá cada sección antes de exportar.",
      });
    } catch (err) {
      setFeedback({
        variant: "error",
        text: formatErrorMessage(err, "Error al generar el informe con IA."),
      });
    } finally {
      setGenerating(false);
    }
  }, [report.id, saveAll]);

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
        setFeedback({ variant: "success", text: "Sección regenerada." });
      } catch (err) {
        setFeedback({
          variant: "error",
          text: formatErrorMessage(err, "Error al regenerar la sección."),
        });
      } finally {
        setRegeneratingSectionKey(null);
      }
    },
    [report.id, saveAll]
  );

  const exportDocx = useCallback(async () => {
    const saved = await saveAll(false);
    if (!saved) return;

    setExporting(true);
    setFeedback({ variant: "info", text: "Armando archivo Word (.docx)..." });
    try {
      const fallbackFilename = `Informe_${patient.full_name.replace(/\s+/g, "_")}.docx`;
      const includeSignatureData = getIncludeSignatureDataPreference(userId);
      const exported = await reportsService.exportDocx(
        report.id,
        fallbackFilename,
        includeSignatureData
      );
      triggerBrowserDownload(exported.blob, exported.filename);
      setFeedback({ variant: "success", text: "Word descargado correctamente." });
    } catch (err) {
      setFeedback({
        variant: "error",
        text: formatErrorMessage(err, "No se pudo exportar el Word."),
      });
    } finally {
      setExporting(false);
    }
  }, [patient.full_name, report.id, saveAll]);

  const value = useMemo<ReportWorkflowContextValue>(
    () => ({
      userId,
      patient,
      report,
      testResults,
      step,
      saving,
      computing,
      generating,
      exporting,
      regeneratingSectionKey,
      feedback,
      clearFeedback,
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
      generateWithAI,
      regenerateSection,
      exportDocx,
    }),
    [
      userId,
      patient,
      report,
      testResults,
      step,
      saving,
      computing,
      generating,
      exporting,
      regeneratingSectionKey,
      feedback,
      clearFeedback,
      updateReportField,
      updatePerception,
      toggleReferral,
      updateSection,
      addTest,
      updateTest,
      deleteTest,
      saveAll,
      computeScores,
      generateWithAI,
      regenerateSection,
      exportDocx,
    ]
  );

  return (
    <ReportWorkflowContext.Provider value={value}>{children}</ReportWorkflowContext.Provider>
  );
}
