import catalogJson from "./catalog.json";
import type { TestTemplate } from "@/types";

export const TEST_CATALOG: TestTemplate[] = catalogJson as TestTemplate[];

export function getCatalogTemplate(code: string): TestTemplate | undefined {
  return TEST_CATALOG.find((t) => t.code === code);
}

export const CATEGORY_LABELS: Record<string, string> = {
  cognitive: "Cognitivo / Madurez",
  attention: "Atención y Conducta",
  executive: "Funciones Ejecutivas",
  visomotor: "Visomotor",
  reading: "Lectoescritura / Dislexia",
  adaptive: "Conducta Adaptativa",
  pedagogical: "Pedagógico",
};
