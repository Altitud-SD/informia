import { createClient } from "@/lib/supabase/client";
import { toSupabaseApiError } from "@/services/api/supabaseError";
import { mergePatientDniIntoNotes } from "@/utils/patientDni";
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

  async updatePatientDni(
    patientId: string,
    dni: string,
    existingNotes?: string | null
  ): Promise<Patient> {
    const supabase = createClient();
    const nextNotes = mergePatientDniIntoNotes(existingNotes, dni);
    const { data, error } = await supabase
      .from("patients")
      .update({ notes: nextNotes })
      .eq("id", patientId)
      .select("*")
      .single();
    if (error) {
      throw toSupabaseApiError(error, "No se pudo guardar el DNI del paciente.");
    }
    return data as Patient;
  },
};
