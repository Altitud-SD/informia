import type { ClinicalPerception, DiagnosisMode, ReportStatus, ReportWorkflowStep } from "@/types";

export const DEFAULT_CLINICAL_PERCEPTION: ClinicalPerception = {
  hypotheses: "",
  diagnosis_mode: "presumptive",
  diagnostic_impression: "",
  diagnostic_codes: [],
  needs_cud: false,
  needs_mai: false,
  needs_at: false,
  key_family_notes: "",
  key_school_notes: "",
  referrals: [],
  clinic_name: "",
  clinic_address: "",
  patient_dni: "",
  report_type: "tests",
  evaluation_period: "",
  target_period: "",
  current_situation: "",
  progress_and_work_done: "",
  next_stage_objectives: "",
  school_articulation: "",
  family_notifications: "",
  general_recommendations: "",
};

export const REFERRAL_OPTIONS = [
  "Psicopedagogía",
  "Fonoaudiología",
  "Terapia Ocupacional",
  "Psicología",
  "Neurología Infantil / Adultos",
  "Psiquiatría",
] as const;

export const DIAGNOSIS_MODE_OPTIONS: ReadonlyArray<{ value: DiagnosisMode; label: string }> = [
  { value: "presumptive", label: "Perfil compatible / Diagnóstico presuntivo" },
  { value: "confirmed", label: "Diagnóstico confirmado / Encuadre clínico" },
  { value: "inconclusive", label: "En seguimiento / Sin diagnóstico cerrado aún" },
  { value: "descriptive_only", label: "Solo perfil de fortalezas y debilidades" },
];

export const REPORT_STATUS_OPTIONS: ReadonlyArray<{ value: ReportStatus; label: string }> = [
  { value: "draft", label: "Borrador" },
  { value: "review", label: "En revisión" },
  { value: "final", label: "Finalizado" },
];

export const REPORT_STATUS_BADGE: Record<ReportStatus, { label: string; classes: string }> = {
  draft: {
    label: "Borrador",
    classes: "bg-surface-subtle text-ink-secondary border border-line-subtle",
  },
  review: {
    label: "En revisión",
    classes: "bg-warning-bg text-warning-ink border border-warning-border",
  },
  final: {
    label: "Finalizado",
    classes: "bg-success-bg text-success-ink border border-success-border",
  },
};

export const FREE_TEXT_PRIVACY_HINT =
  "Evitá incluir datos personales (nombres, apellidos, DNI, teléfonos o direcciones). Usá roles genéricos o iniciales (ej. 'su madre', 'hermano mayor', 'neuróloga', 'docente', 'M.').";

export const WORKSPACE_STEPS: ReadonlyArray<{ id: ReportWorkflowStep; label: string }> = [
  { id: 1, label: "1. Datos y Motivo" },
  { id: 2, label: "2. Batería de Tests" },
  { id: 3, label: "3. Percepción Clínica" },
  { id: 4, label: "4. Informe Final" },
];

export const EVOLUTIVE_WORKSPACE_STEPS: ReadonlyArray<{ id: ReportWorkflowStep; label: string }> = [
  { id: 1, label: "1. Datos y Encuadre" },
  { id: 2, label: "2. Evolución y Objetivos" },
  { id: 3, label: "3. Informe Final" },
];
