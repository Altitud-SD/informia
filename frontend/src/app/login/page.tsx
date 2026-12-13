import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/LoginForm";
import { AuthLayout } from "@/layouts/AuthLayout";

export const metadata: Metadata = {
  title: "Iniciar sesión",
  description: "Accedé a tu cuenta profesional de Informia para gestionar evaluaciones e informes.",
  alternates: {
    canonical: "/login",
  },
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ reason?: string }>;
}) {
  const { reason } = await searchParams;
  const initialNotice =
    reason === "timeout"
      ? "Tu sesión se cerró automáticamente tras 30 minutos de inactividad para proteger los datos de tus pacientes."
      : undefined;

  return (
    <AuthLayout>
      <LoginForm initialNotice={initialNotice} />
    </AuthLayout>
  );
}
