import type { ReportType } from "./report";

export type StyleExamplesByType = Record<ReportType, string[]>;
export type RawStyleExamples = string[] | Partial<StyleExamplesByType> | null | undefined;

export interface ProfessionalProfile {
  id: string;
  full_name: string;
  title: string;
  license_info: string;
  clinic_header: string;
  contact_email: string;
  phone: string;
  signature_path: string | null;
  style_examples: RawStyleExamples;
}

export interface ExtractStyleExampleResponse {
  filename: string;
  extracted_text: string;
  char_count: number;
  truncated: boolean;
}
