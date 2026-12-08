import { useMemo } from "react";
import { CATEGORY_LABELS, TEST_CATALOG, getCatalogTemplate } from "@/constants/catalog";

export function useTestCatalog() {
  return useMemo(
    () => ({
      templates: TEST_CATALOG,
      categoryLabels: CATEGORY_LABELS,
      getByCode: getCatalogTemplate,
    }),
    []
  );
}
