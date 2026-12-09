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

export default function LoginPage() {
  return (
    <AuthLayout>
      <LoginForm />
    </AuthLayout>
  );
}
