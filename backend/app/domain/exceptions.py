from enum import StrEnum


class ErrorCode(StrEnum):
    AUTH_MISSING_TOKEN = "AUTH_MISSING_TOKEN"
    AUTH_INVALID_TOKEN_FORMAT = "AUTH_INVALID_TOKEN_FORMAT"
    AUTH_TOKEN_EXPIRED = "AUTH_TOKEN_EXPIRED"
    AUTH_INVALID_TOKEN = "AUTH_INVALID_TOKEN"
    AUTH_CONFIG_MISSING = "AUTH_CONFIG_MISSING"
    INVALID_REPORT_ID = "INVALID_REPORT_ID"
    REPORT_NOT_FOUND = "REPORT_NOT_FOUND"
    PATIENT_NOT_FOUND = "PATIENT_NOT_FOUND"
    REPORT_INVALID_BIRTH_DATE = "REPORT_INVALID_BIRTH_DATE"
    REPORT_INVALID_EVALUATION_DATE = "REPORT_INVALID_EVALUATION_DATE"
    REPORT_EVALUATION_BEFORE_BIRTH = "REPORT_EVALUATION_BEFORE_BIRTH"
    REPORT_SECTION_NOT_FOUND = "REPORT_SECTION_NOT_FOUND"
    REPORT_NO_SECTIONS_TO_REGENERATE = "REPORT_NO_SECTIONS_TO_REGENERATE"
    REPORT_INSUFFICIENT_DATA_FOR_GENERATION = "REPORT_INSUFFICIENT_DATA_FOR_GENERATION"
    TEST_TEMPLATE_NOT_FOUND = "TEST_TEMPLATE_NOT_FOUND"
    CATALOG_LOAD_FAILED = "CATALOG_LOAD_FAILED"
    AI_NOT_CONFIGURED = "AI_NOT_CONFIGURED"
    AI_TIMEOUT = "AI_TIMEOUT"
    AI_RATE_LIMITED = "AI_RATE_LIMITED"
    AI_INVALID_RESPONSE = "AI_INVALID_RESPONSE"
    AI_GENERATION_FAILED = "AI_GENERATION_FAILED"
    PERSISTENCE_ERROR = "PERSISTENCE_ERROR"
    STORAGE_DOWNLOAD_FAILED = "STORAGE_DOWNLOAD_FAILED"
    DOCX_EXPORT_FAILED = "DOCX_EXPORT_FAILED"
    STYLE_FILE_TOO_LARGE = "STYLE_FILE_TOO_LARGE"
    STYLE_FILE_UNSUPPORTED_TYPE = "STYLE_FILE_UNSUPPORTED_TYPE"
    STYLE_FILE_EXTRACTION_FAILED = "STYLE_FILE_EXTRACTION_FAILED"
    STYLE_FILE_EMPTY_TEXT = "STYLE_FILE_EMPTY_TEXT"
    VALIDATION_ERROR = "VALIDATION_ERROR"
    INTERNAL_SERVER_ERROR = "INTERNAL_SERVER_ERROR"


class AppError(Exception):
    def __init__(self, code: ErrorCode, message: str, http_status: int) -> None:
        super().__init__(message)
        self.code = code
        self.message = message
        self.http_status = http_status


class AuthenticationError(AppError):
    def __init__(self, code: ErrorCode, message: str) -> None:
        super().__init__(code=code, message=message, http_status=401)


class ConfigurationError(AppError):
    def __init__(self, code: ErrorCode, message: str) -> None:
        super().__init__(code=code, message=message, http_status=500)


class ValidationDomainError(AppError):
    def __init__(self, code: ErrorCode, message: str) -> None:
        super().__init__(code=code, message=message, http_status=400)


class ResourceNotFoundError(AppError):
    def __init__(self, code: ErrorCode, message: str) -> None:
        super().__init__(code=code, message=message, http_status=404)


class ConflictDomainError(AppError):
    def __init__(self, code: ErrorCode, message: str) -> None:
        super().__init__(code=code, message=message, http_status=409)


class ExternalDependencyError(AppError):
    def __init__(self, code: ErrorCode, message: str, http_status: int = 502) -> None:
        super().__init__(code=code, message=message, http_status=http_status)
