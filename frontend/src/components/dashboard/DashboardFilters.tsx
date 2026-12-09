"use client";

import { Search } from "lucide-react";
import { REPORT_STATUS_OPTIONS } from "@/constants/clinical";
import type { ReportStatus } from "@/types";

export function DashboardFilters({
  search,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
}: {
  search: string;
  onSearchChange: (value: string) => void;
  statusFilter: ReportStatus | "all";
  onStatusFilterChange: (value: ReportStatus | "all") => void;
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
          className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
          aria-hidden="true"
        />
        <input
          type="search"
          aria-label="Buscar por nombre del paciente o título del informe"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Buscar por nombre del paciente o título del informe..."
          className="w-full rounded-lg border border-slate-200 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-600 focus:outline-none"
        />
      </div>

      <select
        aria-label="Filtrar por estado"
        value={statusFilter}
        onChange={(e) => onStatusFilterChange(e.target.value as ReportStatus | "all")}
        className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-brand-600 focus:outline-none"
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
