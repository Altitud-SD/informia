import type { Patient } from "./patient";

export type ReportStatus = "draft" | "review" | "final";
export type DiagnosisMode = "confirmed" | "presumptive" | "inconclusive" | "descriptive_only";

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
