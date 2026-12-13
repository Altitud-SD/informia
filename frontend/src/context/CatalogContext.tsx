"use client";

import { createContext, useCallback, useEffect, useMemo, useState } from "react";
import { catalogService } from "@/services/catalogService";
import { formatErrorMessage } from "@/utils/errorMessages";
import type { TestTemplate } from "@/types";

export interface CatalogContextValue {
  templates: TestTemplate[];
  loading: boolean;
  error: string | null;
  reload: () => Promise<void>;
  getByCode: (code: string) => TestTemplate | undefined;
}

export const CatalogContext = createContext<CatalogContextValue | undefined>(undefined);

export function CatalogProvider({ children }: { children: React.ReactNode }) {
  const [templates, setTemplates] = useState<TestTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadCatalog = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    try {
      const items = await catalogService.listTemplates(signal);
      if (!signal?.aborted) {
        setTemplates(Array.isArray(items) ? items : []);
      }
    } catch (err) {
      if (signal?.aborted || (err instanceof Error && err.name === "AbortError")) {
        return;
      }
      setError(
        formatErrorMessage(
          err,
          "No se pudieron cargar los tests disponibles. Intentá recargar la página."
        )
      );
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadCatalog(controller.signal);
    return () => controller.abort();
  }, [loadCatalog]);

  const templateMap = useMemo(() => {
    const map = new Map<string, TestTemplate>();
    templates.forEach((template) => map.set(template.code, template));
    return map;
  }, [templates]);

  const getByCode = useCallback(
    (code: string) => templateMap.get(code),
    [templateMap]
  );

  const reload = useCallback(async () => {
    await loadCatalog();
  }, [loadCatalog]);

  const value = useMemo<CatalogContextValue>(
    () => ({
      templates,
      loading,
      error,
      reload,
      getByCode,
    }),
    [templates, loading, error, reload, getByCode]
  );

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}
