"use client";

import { useContext } from "react";
import { ReportContext } from "@/context/ReportContext";

export function useReportWorkspace() {
  const ctx = useContext(ReportContext);
  if (!ctx) {
    throw new Error("useReportWorkspace debe usarse dentro de <ReportProvider>.");
  }
  return ctx;
}
