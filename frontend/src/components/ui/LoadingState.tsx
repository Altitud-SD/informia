import { Loader2 } from "lucide-react";

export function LoadingState({ message = "Cargando..." }: { message?: string }) {
  return (
    <section
      role="status"
      aria-live="polite"
      className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white p-8 text-sm text-slate-600"
    >
      <Loader2 className="h-4 w-4 animate-spin text-brand-700" aria-hidden="true" />
      <span>{message}</span>
    </section>
  );
}
