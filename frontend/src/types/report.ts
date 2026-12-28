import type { Patient } from "./patient";

export type ReportStatus = "draft" | "review" | "final";
export type DiagnosisMode = "confirmed" | "presumptive" | "inconclusive" | "descriptive_only";
export type ReportWorkflowStep = 1 | 2 | 3 | 4;
export type ReportGenerationMode = "ai_assisted" | "template_from_references";
export type ReportType = "tests" | "evolutive";

export interface ClinicalPerception {
  hypotheses: string;
  diagnosis_mode: DiagnosisMode;
  diagnostic_impression: string;
  diagnostic_codes: string[];
  needs_cud: boolean;
  needs_mai: boolean;
  needs_at: boolean;
  key_family_notes: string;
  key_school_notes: string;
  referrals: string[];
  clinic_name?: string;
  clinic_address?: string;
  patient_dni?: string;
  report_type?: ReportType;
  evaluation_period?: string;
  target_period?: string;
  current_situation?: string;
  progress_and_work_done?: string;
  next_stage_objectives?: string;
  school_articulation?: string;
  family_notifications?: string;
  general_recommendations?: string;
  custom_header_html?: string;
}

export interface GeneratedSection {
  key: string;
  title: string;
  content: string;
  linked_test_code?: string | null;
}

export interface Report {
  id: string;
  owner_id: string;
  patient_id: string;
  previous_report_id: string | null;
  status: ReportStatus;
  report_title: string;
  evaluation_date: string;
  age_at_evaluation: string;
  education_snapshot: string;
  referral_source: string;
  reason_for_consultation: string;
  attitude_during_eval: string;
  clinical_perception: ClinicalPerception;
  generated_sections: GeneratedSection[];
  created_at: string;
  updated_at: string;
  patients?: Patient;
}

export interface CreateReportInput {
  owner_id: string;
  patient_id: string;
  report_title?: string;
  evaluation_date: string;
  education_snapshot: string;
  clinical_perception?: ClinicalPerception;
}

export interface SaveReportDraftInput {
  status: ReportStatus;
  report_title: string;
  evaluation_date: string;
  education_snapshot: string;
  referral_source: string;
  reason_for_consultation: string;
  attitude_during_eval: string;
  clinical_perception: ClinicalPerception;
  generated_sections: GeneratedSection[];
}

export interface DashboardReportFilters {
  search?: string;
  status?: ReportStatus | "all";
}

export interface RegenerateSectionRequest {
  section_key: string;
  instruction: string;
}

export interface GenerateReportResponse {
  age_at_evaluation: string;
  sections: GeneratedSection[];
  status: ReportStatus;
}

export interface RegenerateSectionResponse {
  sections: GeneratedSection[];
}

export interface PreviewAnonymizedResponse {
  age_at_evaluation: string;
  reason_for_consultation: string;
  attitude_during_eval: string;
  clinical_hypotheses: string;
  key_family_notes: string;
  key_school_notes: string;
  style_examples_count: number;
  tests_count: number;
  report_type?: string;
  evaluation_period?: string;
  target_period?: string;
  current_situation?: string;
  progress_and_work_done?: string;
  next_stage_objectives?: string;
  school_articulation?: string;
  family_notifications?: string;
  general_recommendations?: string;
  custom_header_html?: string;
}

export interface AnonymizedOverrides {
  reason_for_consultation?: string;
  attitude_during_eval?: string;
  clinical_hypotheses?: string;
  key_family_notes?: string;
  key_school_notes?: string;
  evaluation_period?: string;
  target_period?: string;
  current_situation?: string;
  progress_and_work_done?: string;
  next_stage_objectives?: string;
  school_articulation?: string;
  family_notifications?: string;
  general_recommendations?: string;
  custom_header_html?: string;
}
