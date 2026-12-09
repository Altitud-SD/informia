export type BackendErrorCode =
  | "AUTH_MISSING_TOKEN"
  | "AUTH_INVALID_TOKEN_FORMAT"
  | "AUTH_TOKEN_EXPIRED"
  | "AUTH_INVALID_TOKEN"
  | "AUTH_CONFIG_MISSING"
  | "INVALID_REPORT_ID"
  | "REPORT_NOT_FOUND"
  | "PATIENT_NOT_FOUND"
  | "REPORT_INVALID_BIRTH_DATE"
  | "REPORT_INVALID_EVALUATION_DATE"
  | "REPORT_EVALUATION_BEFORE_BIRTH"
  | "REPORT_SECTION_NOT_FOUND"
  | "REPORT_NO_SECTIONS_TO_REGENERATE"
  | "REPORT_INSUFFICIENT_DATA_FOR_GENERATION"
  | "TEST_TEMPLATE_NOT_FOUND"
  | "CATALOG_LOAD_FAILED"
  | "AI_NOT_CONFIGURED"
  | "AI_TIMEOUT"
  | "AI_RATE_LIMITED"
  | "AI_INVALID_RESPONSE"
  | "AI_GENERATION_FAILED"
  | "PERSISTENCE_ERROR"
  | "STORAGE_DOWNLOAD_FAILED"
  | "DOCX_EXPORT_FAILED"
  | "STYLE_FILE_TOO_LARGE"
  | "STYLE_FILE_UNSUPPORTED_TYPE"
  | "STYLE_FILE_EXTRACTION_FAILED"
  | "STYLE_FILE_EMPTY_TEXT"
  | "VALIDATION_ERROR"
  | "INTERNAL_SERVER_ERROR"
  | "NETWORK_ERROR"
  | "SUPABASE_ERROR"
  | string;

export interface ApiFieldError {
  field: string;
  message: string;
}

export interface ApiErrorPayload {
  code?: BackendErrorCode;
  message?: string;
  detail?: string;
  errors?: ApiFieldError[];
}

export class ApiError extends Error {
  readonly code: BackendErrorCode;
  readonly status: number;
  readonly fieldErrors: ApiFieldError[];

  constructor(
    message: string,
    code: BackendErrorCode,
    status: number,
    fieldErrors: ApiFieldError[] = []
  ) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
    this.fieldErrors = fieldErrors;
  }

  isUnauthorized(): boolean {
    return (
      this.status === 401 ||
      this.code === "AUTH_TOKEN_EXPIRED" ||
      this.code === "AUTH_INVALID_TOKEN" ||
      this.code === "AUTH_MISSING_TOKEN"
    );
  }
}

export interface ApiRequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  headers?: Record<string, string>;
  requiresAuth?: boolean;
  signal?: AbortSignal;
}

export interface ExportedFilePayload {
  blob: Blob;
  filename: string;
}
