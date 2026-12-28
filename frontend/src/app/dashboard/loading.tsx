import { LoadingState } from "@/components/ui/LoadingState";
import { AppShellLayout } from "@/layouts/AppShellLayout";

export default function DashboardLoading() {
  return (
    <AppShellLayout>
      <LoadingState message="Cargando informes..." />
    </AppShellLayout>
  );
}
