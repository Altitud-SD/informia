import { createClient } from "@/lib/supabase/client";
import {
  ApiError,
  type ApiErrorPayload,
  type ApiFieldError,
  type ApiRequestOptions,
  type ExportedFilePayload,
} from "@/types";

export type ResponseErrorInterceptor = (error: ApiError) => void;

class ApiClient {
  private readonly baseUrl: string;
  private readonly errorInterceptors = new Set<ResponseErrorInterceptor>();

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl.replace(/\/+$/, "");
  }

  onError(interceptor: ResponseErrorInterceptor): () => void {
    this.errorInterceptors.add(interceptor);
    return () => {
      this.errorInterceptors.delete(interceptor);
    };
  }

  async requestJson<TResponse>(path: string, options: ApiRequestOptions = {}): Promise<TResponse> {
    const response = await this.performFetch(path, options, true);
    if (!response.ok) {
      throw await this.buildErrorFromResponse(response);
    }
    if (response.status === 204) {
      return undefined as TResponse;
    }
    return (await response.json()) as TResponse;
  }

  async requestBlob(
    path: string,
    defaultFilename: string,
    options: ApiRequestOptions = {}
  ): Promise<ExportedFilePayload> {
    const response = await this.performFetch(path, options, false);
    if (!response.ok) {
      throw await this.buildErrorFromResponse(response);
    }
    const blob = await response.blob();
    const filename = this.extractFilename(response.headers.get("content-disposition"), defaultFilename);
    return { blob, filename };
  }

  private async performFetch(
    path: string,
    options: ApiRequestOptions,
    includeJsonContentType: boolean
  ): Promise<Response> {
    const { method = "GET", body, headers = {}, requiresAuth = true, signal } = options;
    const requestHeaders = new Headers(headers);
    const isFormData = typeof FormData !== "undefined" && body instanceof FormData;

    if (includeJsonContentType && body !== undefined && !isFormData && !requestHeaders.has("Content-Type")) {
      requestHeaders.set("Content-Type", "application/json");
    }

    if (requiresAuth) {
      const token = await this.resolveAccessToken();
      requestHeaders.set("Authorization", `Bearer ${token}`);
    }

    const url = `${this.baseUrl}${path.startsWith("/") ? path : `/${path}`}`;

    const serializedBody =
      body === undefined ? undefined : isFormData ? body : JSON.stringify(body);

    try {
      return await fetch(url, {
        method,
        headers: requestHeaders,
        body: serializedBody,
        signal,
      });
    } catch (err) {
      if (signal?.aborted || (err instanceof Error && err.name === "AbortError")) {
        throw err;
      }
      const networkError = new ApiError(
        "No pudimos conectarnos en este momento. Verificá tu conexión e intentá nuevamente.",
        "NETWORK_ERROR",
        0
      );
      this.notifyErrorInterceptors(networkError);
      throw networkError;
    }
  }

  private async resolveAccessToken(): Promise<string> {
    const supabase = createClient();
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session?.access_token) {
      const authError = new ApiError(
        "Sesión expirada. Volvé a iniciar sesión.",
        "AUTH_MISSING_TOKEN",
        401
      );
      this.notifyErrorInterceptors(authError);
      throw authError;
    }
    return session.access_token;
  }

  private async buildErrorFromResponse(response: Response): Promise<ApiError> {
    let payload: ApiErrorPayload | null = null;
    try {
      payload = (await response.json()) as ApiErrorPayload;
    } catch {
      payload = null;
    }

    const message =
      payload?.message?.trim() ||
      payload?.detail?.trim() ||
      "Ocurrió un inconveniente temporal. Intentá nuevamente.";
    const code = payload?.code?.trim() || `HTTP_${response.status}`;
    const fieldErrors: ApiFieldError[] = Array.isArray(payload?.errors) ? payload.errors : [];

    const apiError = new ApiError(message, code, response.status, fieldErrors);
    this.notifyErrorInterceptors(apiError);
    return apiError;
  }

  private notifyErrorInterceptors(error: ApiError): void {
    this.errorInterceptors.forEach((interceptor) => {
      interceptor(error);
    });
  }

  private extractFilename(contentDisposition: string | null, fallback: string): string {
    if (!contentDisposition) return fallback;
    const utf8Match = /filename\*=UTF-8''([^;]+)/i.exec(contentDisposition);
    if (utf8Match?.[1]) {
      try {
        return decodeURIComponent(utf8Match[1].trim());
      } catch {
        return utf8Match[1].trim();
      }
    }
    const plainMatch = /filename="?([^";]+)"?/i.exec(contentDisposition);
    if (plainMatch?.[1]) {
      return plainMatch[1].trim();
    }
    return fallback;
  }
}

export const apiClient = new ApiClient("/api/py");
