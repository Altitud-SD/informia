import type { Metadata } from "next";
import { ResetPasswordForm } from "@/components/auth/ResetPasswordForm";
import { AuthLayout } from "@/layouts/AuthLayout";

export const metadata: Metadata = {
  title: "Restablecer clave",
  description: "Creá una nueva contraseña para tu cuenta profesional de Informia.",
  robots: { index: false, follow: false },
};

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const initialInvalidLink = error === "invalid_link";

  return (
    <AuthLayout>
      <ResetPasswordForm initialInvalidLink={initialInvalidLink} />
    </AuthLayout>
  );
}
