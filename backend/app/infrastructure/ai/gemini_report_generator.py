import json
import time
from typing import Any, TypeVar
from google import genai
from google.genai import errors as genai_errors
from google.genai import types
from pydantic import BaseModel, Field, ValidationError

from app.domain.exceptions import ConfigurationError, ErrorCode, ExternalDependencyError
from app.domain.models import ReportSection
from app.domain.ports import ReportGeneratorPort
from app.infrastructure.config import Settings
from app.infrastructure.logging import get_logger

SchemaT = TypeVar("SchemaT", bound=BaseModel)

SYSTEM_INSTRUCTION = "\n".join([
    "Sos una asistente clínica experta en redacción de informes psicopedagógicos y neurocognitivos en español (variante profesional de Argentina).",
    "",
    "REGLAS CLÍNICAS ESTRICTAS:",
    "1. PROHIBIDO INVENTAR DATOS: Usá exclusivamente los puntajes, rangos, observaciones y notas provistas en el JSON del caso. Si un subtest o test no fue cargado, no lo menciones con cifras inventadas.",
    "2. COHERENCIA ENTRE NÚMEROS Y TEXTO: Si el resumen determinístico indica \"Presencia\" en Inatención y \"No Presencia\" en Hiperactividad, redactalo exactamente así.",
    "3. PRIVACIDAD: Referite al evaluado exactamente usando el marcador `[PACIENTE]` (respetando el género gramatical indicado en `patient_gender`: M=masculino, F=femenino, X=neutro) y a la institución educativa como `[ESCUELA]`.",
    "4. ENTRECRUZAMIENTO CLÍNICO: No te limites a repetir la tabla; conectá los índices entre sí (por ej. cómo una memoria de trabajo o atención descendida impacta en la lectura, la escritura, el cálculo o el CIT) e integrá la `mirada_clinica` de la profesional.",
    "5. DIAGNÓSTICO RESPETUOSO: Respetá estrictamente `diagnosis_mode`:",
    "   - `confirmed`: encuadre diagnóstico explícito (incluyendo códigos CIE-11/DSM-5 si fueron provistos).",
    "   - `presumptive`: hablar de \"perfil compatible con...\" o \"indicadores compatibles con...\".",
    "   - `inconclusive`: explicitar que aún no se concluye un diagnóstico cerrado y qué áreas continúan en seguimiento.",
    "   - `descriptive_only`: describir fortalezas y debilidades del perfil sin etiqueta diagnóstica.",
    "6. ORIENTACIONES ACCIONABLES: Redactá orientaciones concretas y diferenciadas para Familia, Escuela (incluyendo MAI/AT si se indicó) y Sugerencias Terapéuticas/CUD si corresponde.",
])


class _GeminiSectionSchema(BaseModel):
    key: str = Field(description="Identificador único en snake_case de la sección")
    title: str = Field(description="Título clínico de la sección en español")
    content: str = Field(
        description="Redacción profesional en español (puede usar listas '- ' y **negritas**, sin inventar puntajes)"
    )
    linked_test_code: str | None = Field(
        default=None,
        description="Si la sección analiza un test puntual, su template_code exacto; si no, null",
    )


class _GeminiFullReportSchema(BaseModel):
    sections: list[_GeminiSectionSchema]


class _GeminiRegeneratedSectionSchema(BaseModel):
    content: str = Field(description="Nuevo contenido redactado para la sección solicitada")


class GeminiReportGenerator(ReportGeneratorPort):
    def __init__(self, settings: Settings) -> None:
        self._settings = settings
        self._logger = get_logger("informia.ai")

    def _build_client(self) -> genai.Client:
        if not self._settings.gemini_api_key:
            raise ConfigurationError(
                ErrorCode.AI_NOT_CONFIGURED,
                "El asistente de redacción no está disponible en este momento.",
            )
        return genai.Client(
            api_key=self._settings.gemini_api_key,
            http_options=types.HttpOptions(timeout=self._settings.ai_timeout_ms),
        )

    def _invoke_structured(self, prompt: str, schema_cls: type[SchemaT]) -> SchemaT:
        client = self._build_client()
        attempts = self._settings.ai_max_retries + 1

        for attempt in range(attempts):
            try:
                response = client.models.generate_content(
                    model=self._settings.gemini_model,
                    contents=prompt,
                    config=types.GenerateContentConfig(
                        system_instruction=SYSTEM_INSTRUCTION,
                        response_mime_type="application/json",
                        response_schema=schema_cls,
                        temperature=0.35,
                    ),
                )
                if not response.text:
                    raise ExternalDependencyError(
                        ErrorCode.AI_INVALID_RESPONSE,
                        "El modelo de IA devolvió una respuesta vacía.",
                    )
                return schema_cls.model_validate_json(response.text)
            except ValidationError as exc:
                self._logger.error(
                    "Gemini returned invalid structured payload",
                    extra={"context": {"error_type": type(exc).__name__}},
                )
                raise ExternalDependencyError(
                    ErrorCode.AI_INVALID_RESPONSE,
                    "No se pudo procesar la redacción automática. Intentá nuevamente.",
                ) from exc
            except genai_errors.APIError as exc:
                is_transient = exc.code in (429, 500, 502, 503, 504)
                self._logger.warning(
                    "Gemini API error",
                    extra={
                        "context": {
                            "status_code": exc.code,
                            "attempt": attempt + 1,
                            "transient": is_transient,
                        }
                    },
                )
                if is_transient and attempt < attempts - 1:
                    time.sleep(min(2.0 * (attempt + 1), 4.0))
                    continue
                if exc.code == 429:
                    raise ExternalDependencyError(
                        ErrorCode.AI_RATE_LIMITED,
                        "Hay muchas solicitudes en este momento. Esperá unos segundos e intentá nuevamente.",
                        http_status=429,
                    ) from exc
                if exc.code == 504:
                    raise ExternalDependencyError(
                        ErrorCode.AI_TIMEOUT,
                        "La redacción tardó más de lo esperado. Intentá nuevamente.",
                        http_status=504,
                    ) from exc
                raise ExternalDependencyError(
                    ErrorCode.AI_GENERATION_FAILED,
                    "No se pudo completar la redacción del informe. Intentá nuevamente.",
                    http_status=502,
                ) from exc
            except ExternalDependencyError:
                raise
            except Exception as exc:
                is_timeout = "timeout" in type(exc).__name__.lower() or "timeout" in str(exc).lower()
                self._logger.error(
                    "Unexpected error calling Gemini",
                    extra={"context": {"error_type": type(exc).__name__, "attempt": attempt + 1}},
                )
                if is_timeout and attempt < attempts - 1:
                    time.sleep(1.5)
                    continue
                if is_timeout:
                    raise ExternalDependencyError(
                        ErrorCode.AI_TIMEOUT,
                        "La redacción tardó más de lo esperado. Intentá nuevamente.",
                        http_status=504,
                    ) from exc
                raise ExternalDependencyError(
                    ErrorCode.AI_GENERATION_FAILED,
                    "No se pudo completar la redacción del informe. Intentá nuevamente.",
                    http_status=502,
                ) from exc

        raise ExternalDependencyError(
            ErrorCode.AI_GENERATION_FAILED,
            "No se pudo completar la redacción del informe. Intentá nuevamente.",
            http_status=502,
        )

    def generate_full_report(
        self,
        anonymized_case_payload: dict[str, Any],
        anonymized_style_examples: list[str],
    ) -> list[ReportSection]:
        examples_block = ""
        if anonymized_style_examples:
            joined = "\n\n---\n\n".join(anonymized_style_examples)
            examples_block = (
                "\n\nEJEMPLOS DE ESTILO PROPIO DE LA PROFESIONAL "
                "(imitá su tono, vocabulario y estructura narrativa, NO copies los datos de los ejemplos):\n"
                f"{joined}"
            )

        if anonymized_case_payload.get("report_type") == "evolutive":
            prompt = "\n".join([
                "Redactá un informe evolutivo psicopedagógico breve, conciso y clínicamente preciso a partir de los datos verificados del caso.",
                "NO inventes pruebas estandarizadas ni puntajes numéricos si `tests_administrados` está vacío.",
                "NO repitas el título de la sección ni el título principal 'Informe Evolutivo' dentro del campo `content`.",
                "",
                "ESTRUCTURA ESPERADA DE SECCIONES (en orden):",
                "1. `informe_evolutivo` (título sugerido: 'Situación clínica y evolutiva', sin repetir 'Informe Evolutivo'): Síntesis diagnóstica/encuadre clínico (integrando Dx si figura en `mirada_clinica`) y situación clínica/pedagógica actual del paciente en consultorio.",
                "2. `avances_y_plan_trabajado`: Avances observados y plan de tratamiento abordado durante el período evaluado (`evaluation_period`).",
                "3. `objetivos_proxima_etapa`: Objetivos terapéuticos concretos y acotados para la próxima etapa o ciclo lectivo (`target_period`), ordenados por áreas si corresponde.",
                "4. `articulacion_y_notificacion`: Intercambio/articulación realizada con la escuela o instituciones y devoluciones o notificaciones comunicadas a los padres/familia.",
                "5. `orientaciones_y_recomendaciones`: Orientaciones prácticas para la escuela, pautas para la familia y recomendaciones generales de continuidad/apoyos (MAI, AT, CUD, derivaciones si aplican).",
                "",
                "DATOS DEL CASO (JSON):",
                json.dumps(anonymized_case_payload, ensure_ascii=False, indent=2),
                examples_block,
            ])
        else:
            prompt = "\n".join([
                "Redactá un informe psicopedagógico completo y bien estructurado a partir de los siguientes datos verificados del caso.",
                "NO repitas el título de la sección ni el título principal del informe dentro del campo `content`.",
                "",
                "ESTRUCTURA ESPERADA DE SECCIONES (en orden):",
                "1. `motivo_consulta`: Motivo de consulta y síntesis de antecedentes / entrevista inicial.",
                "2. `actitud_evaluacion`: Observación de la conducta y actitud durante la evaluación.",
                "3. Una sección por cada prueba administrada en `tests_administrados` (usando `linked_test_code` con su `template_code` exacto), integrando la lectura clínica de sus puntajes y su `behavioral_observation`. Para pruebas Wechsler, destacá primero fortalezas y luego debilidades/disarmonías.",
                "4. `conclusiones`: Síntesis diagnóstica / Impresión clínica integradora (entrecruzando todas las pruebas y la mirada clínica de la profesional).",
                "5. `orientaciones_familia`: Orientaciones claras, empáticas y prácticas para la familia.",
                "6. `orientaciones_escuela`: Orientaciones pedagógicas y adecuaciones de acceso para la escuela (y MAI/AT si aplica).",
                "7. `sugerencias_pronostico`: Sugerencias terapéuticas, interconsultas, CUD (si aplica) y pronóstico.",
                "",
                "DATOS DEL CASO (JSON):",
                json.dumps(anonymized_case_payload, ensure_ascii=False, indent=2),
                examples_block,
            ])

        parsed = self._invoke_structured(prompt, _GeminiFullReportSchema)
        return [
            ReportSection(
                key=sec.key,
                title=sec.title,
                content=sec.content,
                linked_test_code=sec.linked_test_code,
            )
            for sec in parsed.sections
        ]

    def regenerate_section(
        self,
        anonymized_case_payload: dict[str, Any],
        anonymized_section_title: str,
        anonymized_current_content: str,
        anonymized_instruction: str,
    ) -> str:
        effective_instruction = (
            anonymized_instruction.strip()
            or "Mejorar claridad clínica y fluidez manteniendo el contenido fiel a los datos."
        )
        prompt = "\n".join([
            f'Reescribí únicamente la sección "{anonymized_section_title}" del informe psicopedagógico aplicando la instrucción de la profesional y manteniendo total fidelidad a los datos del caso.',
            "",
            "INSTRUCCIÓN DE LA PROFESIONAL:",
            effective_instruction,
            "",
            "TEXTO ACTUAL DE LA SECCIÓN:",
            anonymized_current_content,
            "",
            "CONTEXTO DEL CASO (JSON):",
            json.dumps(anonymized_case_payload, ensure_ascii=False, indent=2),
        ])
        parsed = self._invoke_structured(prompt, _GeminiRegeneratedSectionSchema)
        return parsed.content
