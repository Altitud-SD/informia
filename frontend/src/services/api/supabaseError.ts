import { ApiError } from "@/types";

export function toSupabaseApiError(
  error: { message?: string; code?: string; status?: number } | null,
  fallbackMessage: string
): ApiError {
  const message = error?.message?.trim() || fallbackMessage;
  const code = error?.code?.trim() || "SUPABASE_ERROR";
  const status = typeof error?.status === "number" ? error.status : 500;
  return new ApiError(message, code, status);
}
