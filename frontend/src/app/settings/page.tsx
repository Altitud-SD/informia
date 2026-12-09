import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ProfileSettingsForm } from "@/components/settings/ProfileSettingsForm";
import { AppShellLayout } from "@/layouts/AppShellLayout";
import { createServerSupabase } from "@/lib/supabase/server";
import type { ProfessionalProfile } from "@/types";

export const metadata: Metadata = {
  title: "Mi Perfil y Estilo",
  robots: { index: false, follow: false },
};

export default async function SettingsPage() {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("professional_profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  const initialProfile: ProfessionalProfile = (profile as ProfessionalProfile | null) ?? {
    id: user.id,
    full_name: "",
    title: "Lic. en Psicopedagogía",
    license_info: "",
    clinic_header: "",
    contact_email: user.email ?? "",
    phone: "",
    signature_path: null,
    style_examples: [],
  };

  return (
    <AppShellLayout userEmail={user.email} maxWidthClass="max-w-4xl">
      <ProfileSettingsForm initialProfile={initialProfile} />
    </AppShellLayout>
  );
}
