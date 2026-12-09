import { createClient } from "@/lib/supabase/client";
import { apiRequestBlob, apiRequestJson } from "@/services/httpClient";
import type { GeneratedSection, Report, ReportTestResult } from "@/types";

export const reportsService = {
  async createReport(input: {
    owner_id: string;
    patient_id: string;
    evaluation_date: string;
    education_snapshot: string;
  }): Promise<string> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("reports")
      .insert(input)
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    return data.id as string;
  },

  async deleteReport(reportId: string): Promise<void> {
    const supabase = createClient();
    const { error } = await supabase.from("reports").delete().eq("id", reportId);
    if (error) throw new Error(error.message);
  },

  async saveReportAndTests(report: Report, testResults: ReportTestResult[]): Promise<void> {
    const supabase = createClient();
    const { error: repErr } = await supabase
      .from("reports")
      .update({
        status: report.status,
        report_title: report.report_title,
        evaluation_date: report.evaluation_date,
        education_snapshot: report.education_snapshot,
        referral_source: report.referral_source,
        reason_for_consultation: report.reason_for_consultation,
        attitude_during_eval: report.attitude_during_eval,
        clinical_perception: report.clinical_perception,
        generated_sections: report.generated_sections,
      })
      .eq("id", report.id);

    if (repErr) throw new Error(repErr.message);

    for (let i = 0; i < testResults.length; i++) {
      const tr = testResults[i];
      const { error: trErr } = await supabase
        .from("report_test_results")
        .update({
          variant: tr.variant,
          display_order: i,
          raw_scores: tr.raw_scores,
          behavioral_observation: tr.behavioral_observation,
        })
        .eq("id", tr.id);
      if (trErr) throw new Error(trErr.message);
    }
  },

  async addTestResult(input: {
    owner_id: string;
    report_id: string;
    template_code: string;
    variant: string | null;
    display_order: number;
  }): Promise<ReportTestResult> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("report_test_results")
      .insert({
        ...input,
        raw_scores: {},
        computed_analysis: {},
        behavioral_observation: "",
      })
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return data as ReportTestResult;
  },

  async deleteTestResult(testResultId: string): Promise<void> {
    const supabase = createClient();
    const { error } = await supabase.from("report_test_results").delete().eq("id", testResultId);
    if (error) throw new Error(error.message);
  },

  computeScores(reportId: string) {
    return apiRequestJson<{ age_at_evaluation: string; test_results: ReportTestResult[] }>(
      `/api/py/reports/${reportId}/compute`,
      { method: "POST" }
    );
  },

  generateWithAI(reportId: string) {
    return apiRequestJson<{ age_at_evaluation: string; sections: GeneratedSection[]; status: string }>(
      `/api/py/reports/${reportId}/generate`,
      { method: "POST" }
    );
  },

  regenerateSection(reportId: string, sectionKey: string, instruction: string) {
    return apiRequestJson<{ sections: GeneratedSection[] }>(
      `/api/py/reports/${reportId}/regenerate-section`,
      {
        method: "POST",
        body: JSON.stringify({ section_key: sectionKey, instruction }),
      }
    );
  },

  async downloadDocx(reportId: string, patientName: string): Promise<void> {
    const blob = await apiRequestBlob(`/api/py/reports/${reportId}/export/docx`);
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Informe_${patientName.trim().replace(/\s+/g, "_") || "Paciente"}.docx`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },
};
