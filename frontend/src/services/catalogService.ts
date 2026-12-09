import { apiClient } from "@/services/api/apiClient";
import type { CatalogResponse, TestTemplate } from "@/types";

export const catalogService = {
  async listTemplates(signal?: AbortSignal): Promise<TestTemplate[]> {
    const data = await apiClient.requestJson<CatalogResponse>("/catalog", {
      method: "GET",
      requiresAuth: false,
      signal,
    });
    return data.templates;
  },
};
