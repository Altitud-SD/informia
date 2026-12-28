"use client";

import { AlertBanner } from "@/components/ui/AlertBanner";
import { BrandMark } from "@/components/ui/BrandMark";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/FormField";
import { useLoginForm } from "@/hooks/useLoginForm";
import type { AuthFeedback, LoginMode } from "@/types";

function getSubmitLabel(mode: LoginMode, loading: boolean): string {
  if (mode === "forgot") {
    return loading ? "Enviando..." : "Enviar enlace de recuperación";
  }
  if (mode === "signup") {
    return loading ? "Creando cuenta..." : "Crear cuenta";
  }
  return loading ? "Ingresando..." : "Iniciar sesión";
}

export function LoginForm({
  initialMode = "signin",
  initialFeedback = null,
}: {
  initialMode?: LoginMode;
  initialFeedback?: AuthFeedback | null;
}) {
  const {
    mode,
    email,
    setEmail,
    password,
    setPassword,
    firstName,
    setFirstName,
    lastName,
    setLastName,
    loading,
    feedback,
    switchMode,
    toggleMode,
    handleSubmit,
  } = useLoginForm({ initialMode, initialFeedback });

  const subtitle =
    mode === "forgot" ? "Recuperación de clave" : "Acceso privado para profesionales";

  return (
    <section
      aria-labelledby="login-heading"
      className="w-full max-w-md rounded-2xl border border-line-subtle bg-surface p-6 shadow-sm sm:p-8"
    >
      <header>
        <h1 id="login-heading">
          <BrandMark size="md" subtitle={subtitle} />
        </h1>
      </header>

      <form onSubmit={(e) => void handleSubmit(e)} className="mt-6 space-y-4">
        {mode === "forgot" && (
          <p className="text-sm leading-relaxed text-ink-secondary">
            Ingresá tu correo electrónico y te enviaremos un enlace para restablecer tu clave.
          </p>
        )}

        {mode === "signup" && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <TextField
              label="Nombre"
              type="text"
              required
              autoComplete="given-name"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              placeholder="Claudia"
            />
            <TextField
              label="Apellido"
              type="text"
              required
              autoComplete="family-name"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              placeholder="Fontana"
            />
          </div>
        )}

        <TextField
          label="Correo electrónico"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="nombre@consultorio.com"
        />

        {mode !== "forgot" && (
          <div className="space-y-1.5">
            <TextField
              label="Contraseña"
              type="password"
              required
              minLength={6}
              autoComplete={mode === "signin" ? "current-password" : "new-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mínimo 6 caracteres"
            />
            {mode === "signin" && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => switchMode("forgot")}
                  className="inline-flex min-h-[32px] items-center text-xs font-semibold text-brand-soft-ink underline-offset-2 hover:underline"
                >
                  ¿Olvidaste tu clave?
                </button>
              </div>
            )}
          </div>
        )}

        {feedback && <AlertBanner variant={feedback.variant} message={feedback.text} />}

        <Button type="submit" loading={loading} size="lg" className="w-full">
          {getSubmitLabel(mode, loading)}
        </Button>
      </form>

      <footer className="mt-5 text-center text-xs text-ink-muted">
        {mode === "forgot" ? (
          <>
            ¿Recordaste tu clave?{" "}
            <button
              type="button"
              onClick={() => switchMode("signin")}
              className="inline-flex min-h-[32px] items-center font-semibold text-brand-soft-ink underline-offset-2 hover:underline"
            >
              Volver a iniciar sesión
            </button>
          </>
        ) : (
          <>
            {mode === "signin" ? "¿Primera vez?" : "¿Ya tenés cuenta?"}{" "}
            <button
              type="button"
              onClick={toggleMode}
              className="inline-flex min-h-[32px] items-center font-semibold text-brand-soft-ink underline-offset-2 hover:underline"
            >
              {mode === "signin" ? "Registrate acá" : "Iniciá sesión"}
            </button>
          </>
        )}
      </footer>
    </section>
  );
}
