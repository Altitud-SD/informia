import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";
import { Navbar } from "@/components/layout/Navbar";
import { ProfileSettingsForm } from "@/components/settings/ProfileSettingsForm";
import type { ProfessionalProfile } from "@/types";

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
    <div className="min-h-screen bg-slate-50">
      <Navbar userEmail={user.email} />
      <main className="mx-auto max-w-4xl px-4 py-8">
        <ProfileSettingsForm initialProfile={initialProfile} />
      </main>
    </div>
  );
}
