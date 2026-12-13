"use client";

import { AlertBanner } from "@/components/ui/AlertBanner";
import { BrandMark } from "@/components/ui/BrandMark";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/FormField";
import { useLoginForm } from "@/hooks/useLoginForm";

export function LoginForm({ initialNotice }: { initialNotice?: string }) {
  const {
    mode,
    email,
    setEmail,
    password,
    setPassword,
    fullName,
    setFullName,
    loading,
    feedback,
    toggleMode,
    handleSubmit,
  } = useLoginForm(initialNotice);

  return (
    <section
      aria-labelledby="login-heading"
      className="w-full max-w-md rounded-2xl border border-line-subtle bg-surface p-6 shadow-sm sm:p-8"
    >
      <header>
        <h1 id="login-heading">
          <BrandMark size="md" subtitle="Acceso privado para profesionales" />
        </h1>
      </header>

      <form onSubmit={(e) => void handleSubmit(e)} className="mt-6 space-y-4">
        {mode === "signup" && (
          <TextField
            label="Nombre profesional"
            type="text"
            required
            autoComplete="name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Lic. Claudia Fontana"
          />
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

        {feedback && <AlertBanner variant={feedback.variant} message={feedback.text} />}

        <Button type="submit" loading={loading} size="lg" className="w-full">
          {loading ? "Ingresando..." : mode === "signin" ? "Iniciar sesión" : "Crear cuenta"}
        </Button>
      </form>

      <footer className="mt-5 text-center text-xs text-ink-muted">
        {mode === "signin" ? "¿Primera vez?" : "¿Ya tenés cuenta?"}{" "}
        <button
          type="button"
          onClick={toggleMode}
          className="inline-flex min-h-[32px] items-center font-semibold text-brand-soft-ink underline-offset-2 hover:underline"
        >
          {mode === "signin" ? "Registrate acá" : "Iniciá sesión"}
        </button>
      </footer>
    </section>
  );
}
