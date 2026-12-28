import { createClient } from "@/lib/supabase/client";
import { apiClient } from "@/services/api/apiClient";
import { toSupabaseApiError } from "@/services/api/supabaseError";
import type {
  AnonymizedOverrides,
  ComputeReportResponse,
  CreateReportInput,
  CreateTestResultInput,
  DashboardReportFilters,
  ExportedFilePayload,
  GenerateReportResponse,
  PreviewAnonymizedResponse,
  RegenerateSectionRequest,
  RegenerateSectionResponse,
  Report,
  ReportGenerationMode,
  ReportTestResult,
  SaveReportDraftInput,
} from "@/types";

export const reportsService = {
  async listReports(filters: DashboardReportFilters = {}): Promise<Report[]> {
    const supabase = createClient();
    let query = supabase
      .from("reports")
      .select("*, patients(*)")
      .order("updated_at", { ascending: false });

    if (filters.status && filters.status !== "all") {
      query = query.eq("status", filters.status);
    }

    const { data, error } = await query;
    if (error) {
      throw toSupabaseApiError(error, "No se pudieron obtener los informes.");
    }
    return (data ?? []) as Report[];
  },

  async createReport(input: CreateReportInput): Promise<string> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("reports")
      .insert(input)
      .select("id")
      .single();
    if (error) {
      throw toSupabaseApiError(error, "No se pudo crear el informe.");
    }
    return data.id as string;
  },

  async saveReportAndTests(
    reportId: string,
    draft: SaveReportDraftInput,
    testResults: ReportTestResult[]
  ): Promise<void> {
    const supabase = createClient();
    const { error: reportError } = await supabase
      .from("reports")
      .update(draft)
      .eq("id", reportId);
    if (reportError) {
      throw toSupabaseApiError(reportError, "No se pudo guardar el borrador del informe.");
    }

    if (testResults.length === 0) {
      return;
    }

    const payload = testResults.map((testResult, index) => ({
      id: testResult.id,
      owner_id: testResult.owner_id,
      report_id: testResult.report_id,
      template_code: testResult.template_code,
      variant: testResult.variant,
      display_order: index,
      raw_scores: testResult.raw_scores,
      behavioral_observation: testResult.behavioral_observation,
    }));

    const { error: testsError } = await supabase
      .from("report_test_results")
      .upsert(payload, { onConflict: "id" });
    if (testsError) {
      throw toSupabaseApiError(testsError, "No se pudieron guardar los puntajes de los tests.");
    }
  },

  async addTestResult(input: CreateTestResultInput): Promise<ReportTestResult> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("report_test_results")
      .insert(input)
      .select("*")
      .single();
    if (error) {
      throw toSupabaseApiError(error, "No se pudo agregar el test al informe.");
    }
    return data as ReportTestResult;
  },

  async deleteTestResult(testResultId: string): Promise<void> {
    const supabase = createClient();
    const { error } = await supabase.from("report_test_results").delete().eq("id", testResultId);
    if (error) {
      throw toSupabaseApiError(error, "No se pudo quitar el test del informe.");
    }
  },

  async deleteReport(reportId: string): Promise<void> {
    const supabase = createClient();
    const { error } = await supabase.from("reports").delete().eq("id", reportId);
    if (error) {
      throw toSupabaseApiError(error, "No se pudo eliminar el informe.");
    }
  },

  computeReport(reportId: string): Promise<ComputeReportResponse> {
    return apiClient.requestJson<ComputeReportResponse>(`/reports/${reportId}/compute`, {
      method: "POST",
    });
  },

  previewAnonymized(reportId: string): Promise<PreviewAnonymizedResponse> {
    return apiClient.requestJson<PreviewAnonymizedResponse>(
      `/reports/${reportId}/preview-anonymized`,
      {
        method: "POST",
      }
    );
  },

  generateReport(
    reportId: string,
    mode: ReportGenerationMode = "ai_assisted",
    anonymizedOverrides?: AnonymizedOverrides
  ): Promise<GenerateReportResponse> {
    return apiClient.requestJson<GenerateReportResponse>(`/reports/${reportId}/generate`, {
      method: "POST",
      body: anonymizedOverrides
        ? { mode, anonymized_overrides: anonymizedOverrides }
        : { mode },
    });
  },

  regenerateSection(
    reportId: string,
    payload: RegenerateSectionRequest
  ): Promise<RegenerateSectionResponse> {
    return apiClient.requestJson<RegenerateSectionResponse>(
      `/reports/${reportId}/regenerate-section`,
      {
        method: "POST",
        body: payload,
      }
    );
  },

  exportDocx(
    reportId: string,
    fallbackFilename: string,
    includeSignatureData = true
  ): Promise<ExportedFilePayload> {
    return apiClient.requestBlob(
      `/reports/${reportId}/export/docx?include_signature_data=${includeSignatureData}`,
      fallbackFilename,
      {
        method: "GET",
      }
    );
  },
};
