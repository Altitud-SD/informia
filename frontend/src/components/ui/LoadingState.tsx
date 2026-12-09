import { Loader2 } from "lucide-react";

export function LoadingState({ message = "Cargando..." }: { message?: string }) {
  return (
    <section
      role="status"
      aria-live="polite"
      className="flex items-center justify-center gap-2 rounded-xl border border-line-subtle bg-surface p-8 text-sm text-ink-secondary"
    >
      <Loader2 className="h-4 w-4 animate-spin text-brand-primary" aria-hidden="true" />
      <span>{message}</span>
    </section>
  );
}
