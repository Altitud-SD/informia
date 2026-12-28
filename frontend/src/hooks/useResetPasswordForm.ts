"use client";

import { useEffect, useState } from "react";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import { authService } from "@/services/authService";
import { toSupabaseApiError } from "@/services/api/supabaseError";
import { formatErrorMessage } from "@/utils/errorMessages";
import type { AuthFeedback } from "@/types";

const INVALID_LINK_MESSAGE =
  "El enlace de recuperación es inválido o ya venció. Solicitá uno nuevo.";

const EMAIL_OTP_TYPES = new Set<EmailOtpType>([
  "signup",
  "invite",
  "magiclink",
  "recovery",
  "email_change",
  "email",
]);

export function useResetPasswordForm(initialInvalidLink = false) {
  const [checkingSession, setCheckingSession] = useState(!initialInvalidLink);
  const [sessionReady, setSessionReady] = useState(false);
  const [linkError, setLinkError] = useState<string | null>(
    initialInvalidLink ? INVALID_LINK_MESSAGE : null
  );
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [feedback, setFeedback] = useState<AuthFeedback | null>(null);

  useEffect(() => {
    if (initialInvalidLink) {
      return;
    }

    let isMounted = true;
    let hashTimeoutId: number | undefined;
    const supabase = createClient();

    const markSessionReady = () => {
      if (!isMounted) return;
      if (hashTimeoutId !== undefined) {
        window.clearTimeout(hashTimeoutId);
      }
      setSessionReady(true);
      setLinkError(null);
      setCheckingSession(false);
    };

    const markLinkInvalid = (message = INVALID_LINK_MESSAGE) => {
      if (!isMounted) return;
      setSessionReady(false);
      setLinkError(message);
      setCheckingSession(false);
    };

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" || session?.user) {
        markSessionReady();
      }
    });

    async function verifyRecoverySession() {
      const searchParams = new URLSearchParams(window.location.search);
      const hashString = window.location.hash.replace(/^#/, "");
      const hashParams = new URLSearchParams(hashString);

      if (searchParams.get("error") || hashParams.get("error")) {
        markLinkInvalid();
        return;
      }

      const code = searchParams.get("code");
      const tokenHash = searchParams.get("token_hash");
      const typeParam = searchParams.get("type");

      try {
        if (code) {
          const { data, error } = await supabase.auth.exchangeCodeForSession(code);
          if (error || !data.session) {
            markLinkInvalid(
              error ? toSupabaseApiError(error, INVALID_LINK_MESSAGE).message : INVALID_LINK_MESSAGE
            );
            return;
          }
          window.history.replaceState({}, "", "/reset-password");
          markSessionReady();
          return;
        }

        if (tokenHash && typeParam && EMAIL_OTP_TYPES.has(typeParam as EmailOtpType)) {
          const { data, error } = await supabase.auth.verifyOtp({
            token_hash: tokenHash,
            type: typeParam as EmailOtpType,
          });
          if (error || !data.session) {
            markLinkInvalid(
              error ? toSupabaseApiError(error, INVALID_LINK_MESSAGE).message : INVALID_LINK_MESSAGE
            );
            return;
          }
          window.history.replaceState({}, "", "/reset-password");
          markSessionReady();
          return;
        }

        const { data, error } = await supabase.auth.getUser();
        if (!error && data.user) {
          markSessionReady();
          return;
        }

        if (hashParams.has("access_token")) {
          hashTimeoutId = window.setTimeout(() => {
            markLinkInvalid();
          }, 2500);
          return;
        }

        markLinkInvalid();
      } catch {
        markLinkInvalid();
      }
    }

    void verifyRecoverySession();

    return () => {
      isMounted = false;
      if (hashTimeoutId !== undefined) {
        window.clearTimeout(hashTimeoutId);
      }
      subscription.unsubscribe();
    };
  }, [initialInvalidLink]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);

    if (password.length < 6) {
      setFeedback({
        variant: "error",
        text: "La contraseña debe tener al menos 6 caracteres.",
      });
      return;
    }

    if (password !== confirmPassword) {
      setFeedback({
        variant: "error",
        text: "Las contraseñas no coinciden.",
      });
      return;
    }

    setLoading(true);
    try {
      await authService.updatePassword(password);
      setCompleted(true);
      setPassword("");
      setConfirmPassword("");
      setFeedback({
        variant: "success",
        text: "Tu clave se actualizó correctamente. Ya podés usar Informia con tu nueva contraseña.",
      });
    } catch (err) {
      setFeedback({
        variant: "error",
        text: formatErrorMessage(err, "No se pudo actualizar la contraseña."),
      });
    } finally {
      setLoading(false);
    }
  }

  return {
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
  };
}
