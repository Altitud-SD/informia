"use client";

import { Plus } from "lucide-react";
import { Button } from "@/components/ui/Button";

export function DashboardHeader({ onCreateReport }: { onCreateReport: () => void }) {
  return (
    <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Informes Psicopedagógicos</h1>
        <p className="text-sm text-slate-500">
          Gestioná tus evaluaciones, completá baterías y generá borradores listos para imprimir.
        </p>
      </div>
      <Button onClick={onCreateReport} icon={<Plus className="h-4 w-4" aria-hidden="true" />}>
        Nuevo informe
      </Button>
    </header>
  );
}
