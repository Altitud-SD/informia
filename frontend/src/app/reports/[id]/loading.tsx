import { LoadingState } from "@/components/ui/LoadingState";
import { AppShellLayout } from "@/layouts/AppShellLayout";

export default function ReportDetailLoading() {
  return (
    <AppShellLayout paddingYClass="py-6">
      <LoadingState message="Abriendo informe..." />
    </AppShellLayout>
  );
}
