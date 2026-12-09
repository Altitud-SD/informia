import { createClient } from "@/lib/supabase/client";
import type { ProfessionalProfile } from "@/types";

export const profilesService = {
  async saveProfile(profile: ProfessionalProfile): Promise<void> {
    const supabase = createClient();
    const cleanedExamples = profile.style_examples
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 3);

    const { error } = await supabase.from("professional_profiles").upsert({
      id: profile.id,
      full_name: profile.full_name,
      title: profile.title,
      license_info: profile.license_info,
      clinic_header: profile.clinic_header,
      contact_email: profile.contact_email,
      phone: profile.phone,
      signature_path: profile.signature_path,
      style_examples: cleanedExamples,
    });
    if (error) throw new Error(error.message);
  },

  async uploadSignature(userId: string, file: File): Promise<string> {
    const supabase = createClient();
    const ext = file.name.split(".").pop() || "png";
    const path = `${userId}/signature.${ext}`;
    const { error } = await supabase.storage.from("signatures").upload(path, file, { upsert: true });
    if (error) throw new Error(error.message);

    await supabase.from("professional_profiles").upsert({ id: userId, signature_path: path });
    return path;
  },
};
