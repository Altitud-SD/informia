"use client";

import { useContext } from "react";
import { ReportWorkflowContext } from "@/context/ReportWorkflowContext";

export function useReportWorkspace() {
  const ctx = useContext(ReportWorkflowContext);
  if (!ctx) {
    throw new Error("useReportWorkspace debe usarse dentro de <ReportWorkflowProvider>.");
  }
  return ctx;
}
