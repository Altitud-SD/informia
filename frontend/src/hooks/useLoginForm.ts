"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authService } from "@/services/authService";
import { formatErrorMessage } from "@/utils/errorMessages";

export function useLoginForm(initialNotice?: string) {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{
    variant: "error" | "success" | "info";
    text: string;
  } | null>(() => (initialNotice ? { variant: "info", text: initialNotice } : null));

  function toggleMode() {
    setMode((prev) => (prev === "signin" ? "signup" : "signin"));
    setFeedback(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setFeedback(null);
    try {
      if (mode === "signin") {
        await authService.signInWithEmail({ email, password });
        router.push("/dashboard");
        router.refresh();
        return;
      }

      const outcome = await authService.signUpWithEmail({
        email,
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
      setFeedback({
        variant: "error",
        text: formatErrorMessage(err, "No se pudo iniciar sesión."),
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
    fullName,
    setFullName,
    loading,
    feedback,
    toggleMode,
    handleSubmit,
  };
}
