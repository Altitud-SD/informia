"use client";

import { Loader2 } from "lucide-react";

type ButtonVariant = "primary" | "secondary" | "outlineBrand" | "ghostDanger" | "solidDanger";
type ButtonSize = "sm" | "md" | "lg";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-brand-cta text-ink-inverse shadow-sm hover:bg-brand-cta-hover active:bg-brand-cta-active",
  secondary:
    "border border-line-subtle bg-surface text-ink-secondary hover:bg-surface-hover active:bg-surface-subtle",
  outlineBrand:
    "border border-brand-soft-border bg-brand-soft-bg text-brand-soft-ink hover:bg-brand-soft-hover",
  ghostDanger:
    "border border-danger-border bg-surface text-danger-ink hover:bg-danger-bg",
  solidDanger:
    "bg-danger-solid text-ink-inverse shadow-sm hover:bg-danger-solid-hover",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "min-h-[36px] px-3 py-1.5 text-xs",
  md: "min-h-[40px] px-4 py-2 text-sm",
  lg: "min-h-[44px] px-5 py-2.5 text-sm",
};

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: React.ReactNode;
}

export function Button({
  type = "button",
  variant = "primary",
  size = "md",
  loading = false,
  disabled,
  icon,
  className = "",
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...rest}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : icon}
      {children}
    </button>
  );
}
