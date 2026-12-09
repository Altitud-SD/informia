"use client";

import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";

type AlertVariant = "error" | "success" | "info";

const ALERT_STYLES: Record<AlertVariant, { container: string; Icon: typeof Info }> = {
  error: {
    container: "border-red-200 bg-red-50 text-red-800",
    Icon: AlertCircle,
  },
  success: {
    container: "border-emerald-200 bg-emerald-50 text-emerald-800",
    Icon: CheckCircle2,
  },
  info: {
    container: "border-brand-200 bg-brand-50 text-brand-900",
    Icon: Info,
  },
};

export function AlertBanner({
  variant,
  message,
  onDismiss,
  className = "",
}: {
  variant: AlertVariant;
  message: string;
  onDismiss?: () => void;
  className?: string;
}) {
  const { container, Icon } = ALERT_STYLES[variant];
  const role = variant === "error" ? "alert" : "status";

  return (
    <aside
      role={role}
      className={`flex items-center justify-between gap-3 rounded-lg border px-4 py-2.5 text-sm ${container} ${className}`}
    >
      <p className="flex items-center gap-2">
        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{message}</span>
      </p>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Cerrar notificación"
          className="rounded p-0.5 opacity-70 transition hover:opacity-100"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </aside>
  );
}
