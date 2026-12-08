"use client";

import { createContext, useState } from "react";
import { getCatalogTemplate } from "@/constants/catalog";
import { DEFAULT_CLINICAL_PERCEPTION } from "@/constants/clinical";
import { reportsService } from "@/services/reportsService";
import type {
  ClinicalPerception,
  GeneratedSection,
  Patient,
  Report,
  ReportStatus,
  ReportTestResult,
} from "@/types";

export type WorkspaceStep = 1 | 2 | 3 | 4;

interface StatusMessage {
  type: "ok" | "error";
  text: string;
}

interface ReportContextValue {
  step: WorkspaceStep;
  setStep: (step: WorkspaceStep) => void;
  report: Report;
  patient: Patient;
  testResults: ReportTestResult[];
  codesText: string;
  setCodesText: (val: string) => void;
  saving: boolean;
  computing: boolean;
  generating: boolean;
  exporting: boolean;
  regenKey: string | null;
  statusMessage: StatusMessage | null;
  updateReportField: <K extends keyof Report>(key: K, value: Report[K]) => void;
  updatePerception: <K extends keyof ClinicalPerception>(key: K, value: ClinicalPerception[K]) => void;
  toggleReferral: (item: string) => void;
  updateSection: (index: number, patch: Partial<GeneratedSection>) => void;
  saveAll: (showBanner?: boolean) => Promise<boolean>;
  addTest: (templateCode: string) => Promise<void>;
  updateTest: (updated: ReportTestResult) => void;
  deleteTest: (testId: string) => Promise<void>;
  computeScores: () => Promise<void>;
  generateWithAI: () => Promise<void>;
  regenerateSection: (sectionKey: string, instruction: string) => Promise<void>;
  exportDocx: () => Promise<void>;
}

export const ReportContext = createContext<ReportContextValue | undefined>(undefined);

export function ReportProvider({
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
  const [step, setStep] = useState<WorkspaceStep>(1);
  const [report, setReport] = useState<Report>({
    ...initialReport,
    clinical_perception: {
      ...DEFAULT_CLINICAL_PERCEPTION,
      ...(initialReport.clinical_perception || {}),
    },
    generated_sections: initialReport.generated_sections || [],
  });
  const [testResults, setTestResults] = useState<ReportTestResult[]>(initialTestResults);
  const [codesText, setCodesText] = useState<string>(
    (initialReport.clinical_perception?.diagnostic_codes || []).join(", ")
  );

  const [saving, setSaving] = useState(false);
  const [computing, setComputing] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [regenKey, setRegenKey] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<StatusMessage | null>(null);

  function updateReportField<K extends keyof Report>(key: K, value: Report[K]) {
    setReport((prev) => ({ ...prev, [key]: value }));
  }

  function updatePerception<K extends keyof ClinicalPerception>(
    key: K,
    value: ClinicalPerception[K]
  ) {
    setReport((prev) => ({
      ...prev,
      clinical_perception: { ...prev.clinical_perception, [key]: value },
    }));
  }

  function toggleReferral(item: string) {
    const current = report.clinical_perception.referrals;
    const next = current.includes(item)
      ? current.filter((r) => r !== item)
      : [...current, item];
    updatePerception("referrals", next);
  }

  function updateSection(index: number, patch: Partial<GeneratedSection>) {
    setReport((prev) => {
      const next = [...prev.generated_sections];
      next[index] = { ...next[index], ...patch };
      return { ...prev, generated_sections: next };
    });
  }

  function buildReportSnapshot(): Report {
    const parsedCodes = codesText
      .split(",")
      .map((c) => c.trim())
      .filter(Boolean);
    return {
      ...report,
      clinical_perception: {
        ...report.clinical_perception,
        diagnostic_codes: parsedCodes,
      },
    };
  }

  async function saveAll(showBanner = true): Promise<boolean> {
    setSaving(true);
    if (showBanner) setStatusMessage(null);
    try {
      const snapshot = buildReportSnapshot();
      await reportsService.saveReportAndTests(snapshot, testResults);
      setReport(snapshot);
      if (showBanner) setStatusMessage({ type: "ok", text: "Cambios guardados." });
      return true;
    } catch (err) {
      setStatusMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Error al guardar.",
      });
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function addTest(templateCode: string) {
    const tpl = getCatalogTemplate(templateCode);
    if (!tpl) return;
    try {
      const created = await reportsService.addTestResult({
        owner_id: userId,
        report_id: report.id,
        template_code: tpl.code,
        variant: tpl.variants.length > 0 ? tpl.variants[0] : null,
        display_order: testResults.length,
      });
      setTestResults((prev) => [...prev, created]);
    } catch (err) {
      setStatusMessage({
        type: "error",
        text: err instanceof Error ? err.message : "No se pudo agregar el test.",
      });
    }
  }

  function updateTest(updated: ReportTestResult) {
    setTestResults((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
  }

  async function deleteTest(testId: string) {
    try {
      await reportsService.deleteTestResult(testId);
      setTestResults((prev) => prev.filter((item) => item.id !== testId));
    } catch (err) {
      setStatusMessage({
        type: "error",
        text: err instanceof Error ? err.message : "No se pudo eliminar el test.",
      });
    }
  }

  async function computeScores() {
    if (!(await saveAll(false))) return;
    setComputing(true);
    setStatusMessage(null);
    try {
      const res = await reportsService.computeScores(report.id);
      setReport((prev) => ({ ...prev, age_at_evaluation: res.age_at_evaluation }));
      setTestResults(res.test_results);
      setStatusMessage({ type: "ok", text: "Baremos y edad cronológica recalculados." });
    } catch (err) {
      setStatusMessage({
        type: "error",
        text: err instanceof Error ? err.message : "No se pudieron calcular los baremos.",
      });
    } finally {
      setComputing(false);
    }
  }

  async function generateWithAI() {
    if (!(await saveAll(false))) return;
    setGenerating(true);
    setStatusMessage(null);
    try {
      const res = await reportsService.generateWithAI(report.id);
      setReport((prev) => ({
        ...prev,
        age_at_evaluation: res.age_at_evaluation,
        generated_sections: res.sections,
        status: res.status as ReportStatus,
      }));
      setStep(4);
      setStatusMessage({
        type: "ok",
        text: "Borrador generado con éxito. Ya podés revisarlo o descargarlo.",
      });
    } catch (err) {
      setStatusMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Error al generar el informe con Gemini.",
      });
    } finally {
      setGenerating(false);
    }
  }

  async function regenerateSection(sectionKey: string, instruction: string) {
    if (!(await saveAll(false))) return;
    setRegenKey(sectionKey);
    setStatusMessage(null);
    try {
      const res = await reportsService.regenerateSection(report.id, sectionKey, instruction);
      setReport((prev) => ({ ...prev, generated_sections: res.sections }));
      setStatusMessage({ type: "ok", text: "Sección actualizada." });
    } catch (err) {
      setStatusMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Error al regenerar la sección.",
      });
    } finally {
      setRegenKey(null);
    }
  }

  async function exportDocx() {
    if (!(await saveAll(false))) return;
    setExporting(true);
    setStatusMessage(null);
    try {
      await reportsService.downloadDocx(report.id, patient.full_name);
    } catch (err) {
      setStatusMessage({
        type: "error",
        text: err instanceof Error ? err.message : "No se pudo exportar el archivo Word.",
      });
    } finally {
      setExporting(false);
    }
  }

  return (
    <ReportContext.Provider
      value={{
        step,
        setStep,
        report,
        patient,
        testResults,
        codesText,
        setCodesText,
        saving,
        computing,
        generating,
        exporting,
        regenKey,
        statusMessage,
        updateReportField,
        updatePerception,
        toggleReferral,
        updateSection,
        saveAll,
        addTest,
        updateTest,
        deleteTest,
        computeScores,
        generateWithAI,
        regenerateSection,
        exportDocx,
      }}
    >
      {children}
    </ReportContext.Provider>
  );
}
