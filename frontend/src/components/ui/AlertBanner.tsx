"use client";

import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from "lucide-react";

type AlertVariant = "error" | "success" | "info" | "warning";

const ALERT_STYLES: Record<AlertVariant, { container: string; Icon: typeof Info }> = {
  error: {
    container: "border-danger-border bg-danger-bg text-danger-ink",
    Icon: AlertCircle,
  },
  success: {
    container: "border-success-border bg-success-bg text-success-ink",
    Icon: CheckCircle2,
  },
  info: {
    container: "border-info-border bg-info-bg text-info-ink",
    Icon: Info,
  },
  warning: {
    container: "border-warning-border bg-warning-bg text-warning-ink",
    Icon: AlertTriangle,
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
      aria-live={variant === "error" ? "assertive" : "polite"}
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
          className="inline-flex min-h-[32px] min-w-[32px] items-center justify-center rounded-md opacity-80 transition hover:bg-surface/60 hover:opacity-100"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </aside>
  );
}
