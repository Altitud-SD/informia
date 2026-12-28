export type Gender = "M" | "F" | "X";

export interface Patient {
  id: string;
  owner_id: string;
  full_name: string;
  birth_date: string;
  gender: Gender;
  school_name: string | null;
  education_level: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreatePatientInput {
  owner_id: string;
  full_name: string;
  birth_date: string;
  gender: Gender;
  school_name: string | null;
  education_level: string;
  notes?: string | null;
}
