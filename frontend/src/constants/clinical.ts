import type { ClinicalPerception, ReportStatus } from "@/types";

export const REFERRAL_OPTIONS = [
  "Psicopedagogía",
  "Fonoaudiología",
  "Terapia Ocupacional",
  "Psicología",
  "Neurología Infantil / Adultos",
  "Psiquiatría",
] as const;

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
};

export const REPORT_STATUS_BADGE: Record<ReportStatus, { label: string; classes: string }> = {
  draft: { label: "Borrador", classes: "bg-slate-100 text-slate-700" },
  review: { label: "En revisión", classes: "bg-amber-100 text-amber-800" },
  final: { label: "Finalizado", classes: "bg-emerald-100 text-emerald-800" },
};
