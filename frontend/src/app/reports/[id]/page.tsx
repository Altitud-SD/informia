import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { ReportWorkspace } from "@/components/reports/ReportWorkspace";
import { AppShellLayout } from "@/layouts/AppShellLayout";
import { createServerSupabase } from "@/lib/supabase/server";
import type { Patient, Report, ReportTestResult } from "@/types";

export const metadata: Metadata = {
  title: "Editor de Informe",
  robots: { index: false, follow: false },
};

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

  const [{ data: report }, { data: testResults }] = await Promise.all([
    supabase
      .from("reports")
      .select("*, patients(*)")
      .eq("id", id)
      .maybeSingle(),
    supabase
      .from("report_test_results")
      .select("*")
      .eq("report_id", id)
      .order("display_order")
      .order("created_at"),
  ]);

  if (!report) {
    notFound();
  }

  return (
    <AppShellLayout userEmail={user.email} paddingYClass="py-6">
      <ReportWorkspace
        userId={user.id}
        initialReport={report as Report}
        patient={report.patients as Patient}
        initialTestResults={(testResults ?? []) as ReportTestResult[]}
      />
    </AppShellLayout>
  );
}
