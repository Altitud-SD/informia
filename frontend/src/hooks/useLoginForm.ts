"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authService } from "@/services/authService";
import { formatErrorMessage } from "@/utils/errorMessages";
import { formatPersonNamePart } from "@/utils/textFormatting";
import type { AuthFeedback, LoginMode } from "@/types";

interface UseLoginFormOptions {
  initialMode?: LoginMode;
  initialFeedback?: AuthFeedback | null;
}

export function useLoginForm({
  initialMode = "signin",
  initialFeedback = null,
}: UseLoginFormOptions = {}) {
  const router = useRouter();
  const [mode, setMode] = useState<LoginMode>(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<AuthFeedback | null>(initialFeedback);

  function updateFirstName(value: string) {
    setFirstName(formatPersonNamePart(value));
  }

  function updateLastName(value: string) {
    setLastName(formatPersonNamePart(value));
  }

  function switchMode(nextMode: LoginMode) {
    setMode(nextMode);
    setPassword("");
    setFeedback(null);
  }

  function toggleMode() {
    switchMode(mode === "signin" ? "signup" : "signin");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setFeedback(null);
    const trimmedEmail = email.trim();

    try {
      if (mode === "forgot") {
        await authService.requestPasswordReset({
          email: trimmedEmail,
          redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
        });
        setFeedback({
          variant: "success",
          text: "Si existe una cuenta con ese correo, te enviamos un enlace para restablecer tu clave. Revisá tu bandeja de entrada y la carpeta de spam.",
        });
        return;
      }

      if (mode === "signin") {
        await authService.signInWithEmail({ email: trimmedEmail, password });
        router.push("/dashboard");
        router.refresh();
        return;
      }

      const fullName = [
        formatPersonNamePart(firstName).trim(),
        formatPersonNamePart(lastName).trim(),
      ]
        .filter(Boolean)
        .join(" ");

      const outcome = await authService.signUpWithEmail({
        email: trimmedEmail,
        password,
        fullName,
        redirectTo: `${window.location.origin}/auth/callback`,
      });
      if (outcome.hasActiveSession) {
        router.push("/dashboard");
        router.refresh();
        return;
      }

      setFeedback({
        variant: "success",
        text: "Cuenta creada. Revisá tu correo para confirmarla o iniciá sesión.",
      });
    } catch (err) {
      const fallback =
        mode === "forgot"
          ? "No se pudo enviar el correo de recuperación."
          : "No se pudo iniciar sesión.";
      setFeedback({
        variant: "error",
        text: formatErrorMessage(err, fallback),
      });
    } finally {
      setLoading(false);
    }
  }

  return {
    mode,
    email,
    setEmail,
    password,
    setPassword,
    firstName,
    setFirstName: updateFirstName,
    lastName,
    setLastName: updateLastName,
    loading,
    feedback,
    switchMode,
    toggleMode,
    handleSubmit,
  };
}
