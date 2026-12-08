import { notFound, redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";
import { Navbar } from "@/components/layout/Navbar";
import { ReportWorkspace } from "@/components/reports/ReportWorkspace";
import type { Patient, Report, ReportTestResult } from "@/types";

export default async function ReportDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: report } = await supabase
    .from("reports")
    .select("*, patients(*)")
    .eq("id", id)
    .maybeSingle();

  if (!report) {
    notFound();
  }

  const { data: testResults } = await supabase
    .from("report_test_results")
    .select("*")
    .eq("report_id", id)
    .order("display_order")
    .order("created_at");

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar userEmail={user.email} />
      <main className="mx-auto max-w-6xl px-4 py-6">
        <ReportWorkspace
          userId={user.id}
          initialReport={report as Report}
          patient={report.patients as Patient}
          initialTestResults={(testResults ?? []) as ReportTestResult[]}
        />
      </main>
    </div>
  );
}
