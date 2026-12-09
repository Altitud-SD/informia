import { createClient } from "@/lib/supabase/client";
import { toSupabaseApiError } from "@/services/api/supabaseError";
import type { CreatePatientInput, Patient } from "@/types";

export const patientsService = {
  async createPatient(input: CreatePatientInput): Promise<Patient> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("patients")
      .insert(input)
      .select("*")
      .single();
    if (error) {
      throw toSupabaseApiError(error, "No se pudo registrar el paciente.");
    }
    return data as Patient;
  },
};
