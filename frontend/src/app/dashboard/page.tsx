import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";
import { Navbar } from "@/components/layout/Navbar";
import { DashboardView } from "@/components/dashboard/DashboardView";
import type { Patient, Report } from "@/types";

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
    <div className="min-h-screen bg-slate-50">
      <Navbar userEmail={user.email} />
      <main className="mx-auto max-w-6xl px-4 py-8">
        <DashboardView
          userId={user.id}
          initialPatients={(patients ?? []) as Patient[]}
          initialReports={(reports ?? []) as Report[]}
        />
      </main>
    </div>
  );
}
