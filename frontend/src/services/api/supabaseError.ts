import { ApiError } from "@/types";

function translateFriendlySupabaseMessage(rawMessage: string | undefined, fallbackMessage: string): string {
  const message = rawMessage?.trim() ?? "";
  if (!message) return fallbackMessage;

  const normalized = message.toLowerCase();
  if (normalized.includes("invalid login credentials")) {
    return "El correo o la contraseña son incorrectos.";
  }
  if (normalized.includes("email not confirmed")) {
    return "Falta confirmar tu correo electrónico. Revisá tu bandeja de entrada.";
  }
  if (normalized.includes("user already registered")) {
    return "Ya existe una cuenta registrada con ese correo.";
  }
  if (normalized.includes("password should be at least")) {
    return "La contraseña debe tener al menos 6 caracteres.";
  }
  if (normalized.includes("different from the old password")) {
    return "La nueva contraseña debe ser distinta a la anterior.";
  }
  if (normalized.includes("weak password")) {
    return "Elegí una contraseña más segura (mínimo 6 caracteres).";
  }
  if (normalized.includes("only request this after")) {
    return "Por seguridad, esperá unos segundos antes de solicitar otro correo.";
  }
  if (
    normalized.includes("auth session missing") ||
    normalized.includes("session_not_found") ||
    normalized.includes("otp_expired") ||
    normalized.includes("expired")
  ) {
    return "El enlace de recuperación es inválido o ya venció. Solicitá uno nuevo.";
  }
  if (normalized.includes("rate limit") || normalized.includes("too many requests")) {
    return "Hiciste demasiados intentos seguidos. Esperá unos minutos y volvé a intentar.";
  }
  if (normalized.includes("row-level security") || normalized.includes("permission denied")) {
    return "No tenés permiso para realizar esta acción.";
  }
  return fallbackMessage;
}

export function toSupabaseApiError(
  error: { message?: string; code?: string; status?: number } | null,
  fallbackMessage: string
): ApiError {
  const message = translateFriendlySupabaseMessage(error?.message, fallbackMessage);
  const code = error?.code?.trim() || "SUPABASE_ERROR";
  const status = typeof error?.status === "number" ? error.status : 500;
  return new ApiError(message, code, status);
}
