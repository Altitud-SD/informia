"use client";

import { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";

export function ModalDialog({
  title,
  subtitle,
  onClose,
  onBackdropClick,
  closeOnEscape = true,
  maxWidthClass = "max-w-lg",
  children,
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  onBackdropClick?: () => void;
  closeOnEscape?: boolean;
  maxWidthClass?: string;
  children: React.ReactNode;
}) {
  const titleId = useId();
  const dialogRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    dialogRef.current?.focus();

    if (!closeOnEscape) {
      return () => {
        previouslyFocused?.focus?.();
      };
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      previouslyFocused?.focus?.();
    };
  }, [onClose, closeOnEscape]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          (onBackdropClick ?? onClose)();
        }
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-backdrop p-4"
    >
      <section
        ref={dialogRef}
        tabIndex={-1}
        className={`max-h-[90vh] w-full ${maxWidthClass} overflow-y-auto rounded-2xl bg-surface p-5 shadow-xl sm:p-6`}
      >
        <header className="flex items-start justify-between gap-4">
          <div>
            <h2 id={titleId} className="text-lg font-bold text-ink">
              {title}
            </h2>
            {subtitle && <p className="mt-0.5 text-xs text-ink-muted">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana"
            className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-md text-ink-muted transition hover:bg-surface-subtle hover:text-ink"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </header>
        <div className="mt-4">{children}</div>
      </section>
    </div>
  );
}
