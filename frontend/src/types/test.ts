export interface TestTemplateItem {
  key: string;
  label: string;
  required?: boolean;
  is_total?: boolean;
  default_cutoff?: number;
  max_score?: number;
}

export interface TestTemplateGroup {
  id: string;
  label: string;
  score_kind: string;
  items: TestTemplateItem[];
}

export interface TestTemplate {
  code: string;
  name: string;
  short_name: string;
  category: string;
  ui_type: string;
  has_chart: boolean;
  variants: string[];
  description: string;
  groups: TestTemplateGroup[];
}

export interface ComputedTestAnalysis {
  variant?: string | null;
  rows: Record<string, string>[];
  strengths: string[];
  weaknesses: string[];
  discrepancies: string[];
  summary_lines: string[];
  chart_series: { label: string; value: number }[];
}

export interface ReportTestResult {
  id: string;
  owner_id: string;
  report_id: string;
  template_code: string;
  variant: string | null;
  display_order: number;
  raw_scores: Record<string, unknown>;
  computed_analysis: ComputedTestAnalysis;
  behavioral_observation: string;
}
