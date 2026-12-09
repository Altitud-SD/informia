"use client";

import { Search } from "lucide-react";
import { REPORT_STATUS_OPTIONS } from "@/constants/clinical";
import type { ReportStatus } from "@/types";

export function DashboardFilters({
  search,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  clinicFilter,
  onClinicFilterChange,
  clinicOptions,
}: {
  search: string;
  onSearchChange: (value: string) => void;
  statusFilter: ReportStatus | "all";
  onStatusFilterChange: (value: ReportStatus | "all") => void;
  clinicFilter: string;
  onClinicFilterChange: (value: string) => void;
  clinicOptions: string[];
}) {
  return (
    <form
      role="search"
      aria-label="Filtrar informes"
      onSubmit={(e) => e.preventDefault()}
      className="flex flex-col gap-3 sm:flex-row sm:items-center"
    >
      <div className="relative flex-1">
        <Search
          className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-muted"
          aria-hidden="true"
        />
        <input
          type="search"
          aria-label="Buscar por nombre del paciente o título del informe"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Buscar por nombre del paciente o título del informe..."
          className="min-h-[40px] w-full rounded-lg border border-line-subtle bg-surface py-2 pr-3 pl-9 text-sm text-ink placeholder:text-ink-muted transition focus:border-brand-600 focus-visible:ring-2 focus-visible:ring-focus-ring"
        />
      </div>

      <select
        aria-label="Filtrar por consultorio"
        value={clinicFilter}
        onChange={(e) => onClinicFilterChange(e.target.value)}
        className="min-h-[40px] rounded-lg border border-line-subtle bg-surface px-3 py-2 text-sm text-ink-secondary transition focus:border-brand-600 focus-visible:ring-2 focus-visible:ring-focus-ring"
      >
        <option value="all">Todos los consultorios</option>
        {clinicOptions.map((clinicName) => (
          <option key={clinicName} value={clinicName}>
            {clinicName}
          </option>
        ))}
      </select>

      <select
        aria-label="Filtrar por estado"
        value={statusFilter}
        onChange={(e) => onStatusFilterChange(e.target.value as ReportStatus | "all")}
        className="min-h-[40px] rounded-lg border border-line-subtle bg-surface px-3 py-2 text-sm text-ink-secondary transition focus:border-brand-600 focus-visible:ring-2 focus-visible:ring-focus-ring"
      >
        <option value="all">Todos los estados</option>
        {REPORT_STATUS_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </form>
  );
}
