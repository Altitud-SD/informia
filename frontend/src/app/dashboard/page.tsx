import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { DashboardView } from "@/components/dashboard/DashboardView";
import { AppShellLayout } from "@/layouts/AppShellLayout";
import { createServerSupabase } from "@/lib/supabase/server";
import type { Patient, Report } from "@/types";

export const metadata: Metadata = {
  title: "Panel de Informes",
  robots: { index: false, follow: false },
};

export default async function DashboardPage() {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [{ data: patients }, { data: reports }] = await Promise.all([
    supabase.from("patients").select("*").order("full_name"),
    supabase
      .from("reports")
      .select("*, patients(*)")
      .order("updated_at", { ascending: false }),
  ]);

  return (
    <AppShellLayout userEmail={user.email}>
      <DashboardView
        userId={user.id}
        initialPatients={(patients ?? []) as Patient[]}
        initialReports={(reports ?? []) as Report[]}
      />
    </AppShellLayout>
  );
}
