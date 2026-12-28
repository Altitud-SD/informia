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

const CATALOG_SESSION_KEY = "informia:catalog_cache_v1";
let memoryCatalogCache: TestTemplate[] | null = null;

function readSessionCatalog(): TestTemplate[] | null {
  if (memoryCatalogCache) return memoryCatalogCache;
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(CATALOG_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      memoryCatalogCache = parsed as TestTemplate[];
      return memoryCatalogCache;
    }
    return null;
  } catch {
    return null;
  }
}

function writeCatalogCache(items: TestTemplate[]): void {
  memoryCatalogCache = items;
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(CATALOG_SESSION_KEY, JSON.stringify(items));
  } catch {
    // Ignorar si sessionStorage no está disponible o excede cuota.
  }
}

export function CatalogProvider({ children }: { children: React.ReactNode }) {
  const [templates, setTemplates] = useState<TestTemplate[]>(() => memoryCatalogCache ?? []);
  const [loading, setLoading] = useState(() => memoryCatalogCache === null);
  const [error, setError] = useState<string | null>(null);

  const loadCatalog = useCallback(async (signal?: AbortSignal, force = false) => {
    if (!force) {
      const cached = readSessionCatalog();
      if (cached) {
        setTemplates(cached);
        setLoading(false);
        setError(null);
        return;
      }
    }

    setLoading(true);
    setError(null);
    try {
      const items = await catalogService.listTemplates(signal);
      if (!signal?.aborted) {
        const normalized = Array.isArray(items) ? items : [];
        setTemplates(normalized);
        if (normalized.length > 0) {
          writeCatalogCache(normalized);
        }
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
    void loadCatalog(controller.signal, false);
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
    await loadCatalog(undefined, true);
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
