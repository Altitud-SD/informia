"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertBanner } from "@/components/ui/AlertBanner";
import { BrandMark } from "@/components/ui/BrandMark";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/FormField";
import { LoadingState } from "@/components/ui/LoadingState";
import { useAuth } from "@/hooks/useAuth";
import { useResetPasswordForm } from "@/hooks/useResetPasswordForm";

export function ResetPasswordForm({
  initialInvalidLink = false,
}: {
  initialInvalidLink?: boolean;
}) {
  const router = useRouter();
  const { signOut } = useAuth();
  const {
    checkingSession,
    sessionReady,
    linkError,
    password,
    setPassword,
    confirmPassword,
    setConfirmPassword,
    loading,
    completed,
    feedback,
    handleSubmit,
  } = useResetPasswordForm(initialInvalidLink);

  async function handleBackToLogin() {
    await signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <section
      aria-labelledby="reset-heading"
      className="w-full max-w-md rounded-2xl border border-line-subtle bg-surface p-6 shadow-sm sm:p-8"
    >
      <header>
        <h1 id="reset-heading">
          <BrandMark size="md" subtitle="Restablecer clave" />
        </h1>
      </header>

      <div className="mt-6 space-y-4">
        {checkingSession && <LoadingState message="Verificando enlace de recuperación..." />}

        {!checkingSession && linkError && !sessionReady && (
          <div className="space-y-4">
            <AlertBanner variant="error" message={linkError} />
            <div className="flex flex-col gap-2">
              <Link
                href="/login?mode=forgot"
                className="inline-flex min-h-[44px] w-full items-center justify-center rounded-lg bg-brand-cta px-5 py-2.5 text-sm font-semibold text-ink-inverse shadow-sm transition hover:bg-brand-cta-hover"
              >
                Solicitar nuevo enlace
              </Link>
              <Link
                href="/login"
                className="inline-flex min-h-[40px] w-full items-center justify-center rounded-lg border border-line-subtle bg-surface px-4 py-2 text-sm font-semibold text-ink-secondary transition hover:bg-surface-hover"
              >
                Volver a iniciar sesión
              </Link>
            </div>
          </div>
        )}

        {!checkingSession && sessionReady && completed && (
          <div className="space-y-4">
            {feedback && <AlertBanner variant={feedback.variant} message={feedback.text} />}
            <div className="flex flex-col gap-2">
              <Link
                href="/dashboard"
                className="inline-flex min-h-[44px] w-full items-center justify-center rounded-lg bg-brand-cta px-5 py-2.5 text-sm font-semibold text-ink-inverse shadow-sm transition hover:bg-brand-cta-hover"
              >
                Ir a Informia
              </Link>
              <Button
                type="button"
                variant="secondary"
                size="md"
                className="w-full"
                onClick={() => void handleBackToLogin()}
              >
                Cerrar sesión e iniciar con mi nueva clave
              </Button>
            </div>
          </div>
        )}

        {!checkingSession && sessionReady && !completed && (
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            <p className="text-sm leading-relaxed text-ink-secondary">
              Elegí una nueva contraseña para tu cuenta profesional.
            </p>

            <TextField
              label="Nueva contraseña"
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mínimo 6 caracteres"
            />

            <TextField
              label="Confirmar nueva contraseña"
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Repetí tu nueva contraseña"
            />

            {feedback && <AlertBanner variant={feedback.variant} message={feedback.text} />}

            <Button type="submit" loading={loading} size="lg" className="w-full">
              {loading ? "Guardando..." : "Guardar nueva clave"}
            </Button>
          </form>
        )}
      </div>
    </section>
  );
}
