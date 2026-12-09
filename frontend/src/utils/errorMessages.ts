import { ApiError } from "@/types";

export function formatErrorMessage(error: unknown, fallbackMessage: string): string {
  if (error instanceof ApiError) {
    if (error.fieldErrors.length > 0) {
      const details = error.fieldErrors
        .map((item) => (item.field ? `${item.field}: ${item.message}` : item.message))
        .join(" | ");
      return `${error.message} (${details})`;
    }
    return error.message;
  }
  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }
  return fallbackMessage;
}
