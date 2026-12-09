export type TestScoreKind =
  | "dual_check"
  | "qualitative"
  | "cutoff"
  | "raw_and_percentile"
  | "composite_and_percentile"
  | "scalar"
  | string;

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
  score_kind: TestScoreKind;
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

export interface CatalogResponse {
  templates: TestTemplate[];
}

export interface ChartSeriesPoint {
  label: string;
  value: number;
}

export interface ComputedTestAnalysis {
  variant?: string | null;
  rows: Record<string, string>[];
  strengths: string[];
  weaknesses: string[];
  discrepancies: string[];
  summary_lines: string[];
  chart_series: ChartSeriesPoint[];
}

export interface DualCheckScoreValue {
  adultez?: boolean;
  infancia?: boolean;
}

export interface QualitativeScoreValue {
  notes?: string;
}

export interface CutoffScoreValue {
  score?: string;
  cutoff?: string;
}

export interface PercentileScoreValue {
  raw?: string;
  percentile?: string;
  note?: string;
}

export type TestRawScoreValue =
  | string
  | DualCheckScoreValue
  | QualitativeScoreValue
  | CutoffScoreValue
  | PercentileScoreValue
  | Record<string, unknown>;

export type TestRawScoresMap = Record<string, TestRawScoreValue>;

export interface ReportTestResult {
  id: string;
  owner_id: string;
  report_id: string;
  template_code: string;
  variant: string | null;
  display_order: number;
  raw_scores: TestRawScoresMap;
  computed_analysis: ComputedTestAnalysis;
  behavioral_observation: string;
}

export interface CreateTestResultInput {
  owner_id: string;
  report_id: string;
  template_code: string;
  variant: string | null;
  display_order: number;
  raw_scores: TestRawScoresMap;
  behavioral_observation: string;
}

export interface ComputeReportResponse {
  age_at_evaluation: string;
  test_results: ReportTestResult[];
}
