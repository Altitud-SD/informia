import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/LoginForm";
import { AuthLayout } from "@/layouts/AuthLayout";
import type { AuthFeedback, LoginMode } from "@/types";

export const metadata: Metadata = {
  title: "Iniciar sesión",
  description: "Accedé a tu cuenta profesional de Informia para gestionar evaluaciones e informes.",
  alternates: {
    canonical: "/login",
  },
};

function resolveInitialFeedback(reason?: string, error?: string): AuthFeedback | null {
  if (reason === "timeout") {
    return {
      variant: "info",
      text: "Tu sesión se cerró automáticamente tras 30 minutos de inactividad para proteger los datos de tus pacientes.",
    };
  }
  if (error === "auth_callback") {
    return {
      variant: "error",
      text: "El enlace de verificación es inválido o ya venció. Intentá nuevamente.",
    };
  }
  return null;
}

function resolveInitialMode(mode?: string): LoginMode {
  if (mode === "forgot" || mode === "signup") {
    return mode;
  }
  return "signin";
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ reason?: string; error?: string; mode?: string }>;
}) {
  const { reason, error, mode } = await searchParams;
  const initialFeedback = resolveInitialFeedback(reason, error);
  const initialMode = resolveInitialMode(mode);

  return (
    <AuthLayout>
      <LoginForm initialMode={initialMode} initialFeedback={initialFeedback} />
    </AuthLayout>
  );
}
