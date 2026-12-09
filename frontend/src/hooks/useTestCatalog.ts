"use client";

import { useContext } from "react";
import { CatalogContext } from "@/context/CatalogContext";

export function useTestCatalog() {
  const ctx = useContext(CatalogContext);
  if (!ctx) {
    throw new Error("useTestCatalog debe usarse dentro de <CatalogProvider>.");
  }
  return ctx;
}
