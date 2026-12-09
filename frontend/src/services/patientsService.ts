import { createClient } from "@/lib/supabase/client";
import type { CreatePatientInput, Patient } from "@/types";

export const patientsService = {
  async createPatient(input: CreatePatientInput): Promise<Patient> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("patients")
      .insert(input)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return data as Patient;
  },
};
