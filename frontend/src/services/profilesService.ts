import { createClient } from "@/lib/supabase/client";
import { apiClient } from "@/services/api/apiClient";
import { toSupabaseApiError } from "@/services/api/supabaseError";
import { normalizeStyleExamplesByType } from "@/utils/profilePreferences";
import type { ExtractStyleExampleResponse, ProfessionalProfile } from "@/types";

export const profilesService = {
  async saveProfile(profile: ProfessionalProfile): Promise<void> {
    const supabase = createClient();
    const normalized = normalizeStyleExamplesByType(profile.style_examples);
    const cleanedExamples = {
      tests: normalized.tests.map((example) => example.trim()).filter(Boolean),
      evolutive: normalized.evolutive.map((example) => example.trim()).filter(Boolean),
    };

    const { error } = await supabase.from("professional_profiles").upsert(
      {
        id: profile.id,
        full_name: profile.full_name,
        title: profile.title,
        license_info: profile.license_info,
        clinic_header: profile.clinic_header,
        contact_email: profile.contact_email,
        phone: profile.phone,
        signature_path: profile.signature_path,
        style_examples: cleanedExamples,
      },
      { onConflict: "id" }
    );
    if (error) {
      throw toSupabaseApiError(error, "No se pudo guardar el perfil profesional.");
    }
  },

  async uploadSignature(userId: string, file: File): Promise<string> {
    const supabase = createClient();
    const extension = file.name.split(".").pop() || "png";
    const path = `${userId}/signature.${extension}`;
    const { error: uploadError } = await supabase.storage
      .from("signatures")
      .upload(path, file, { upsert: true });
    if (uploadError) {
      throw toSupabaseApiError(uploadError, "No se pudo subir la imagen de la firma.");
    }

    const { error: profileError } = await supabase
      .from("professional_profiles")
      .upsert({ id: userId, signature_path: path }, { onConflict: "id" });
    if (profileError) {
      throw toSupabaseApiError(profileError, "Se subió la firma pero no se pudo vincular al perfil.");
    }

    return path;
  },

  extractStyleExample(file: File): Promise<ExtractStyleExampleResponse> {
    const formData = new FormData();
    formData.append("file", file);
    return apiClient.requestJson<ExtractStyleExampleResponse>("/profile/style-examples/extract", {
      method: "POST",
      body: formData,
    });
  },
};
