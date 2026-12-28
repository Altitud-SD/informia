import { LoadingState } from "@/components/ui/LoadingState";
import { AppShellLayout } from "@/layouts/AppShellLayout";

export default function SettingsLoading() {
  return (
    <AppShellLayout maxWidthClass="max-w-4xl">
      <LoadingState message="Cargando perfil..." />
    </AppShellLayout>
  );
}
