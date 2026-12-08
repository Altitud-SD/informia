import json
from typing import Any
from fastapi import HTTPException, status
from google import genai
from google.genai import types

from app.core.config import get_settings
from app.dtos.report_dtos import GeneratedReportDTO, RegeneratedSectionContentDTO
from app.services.anonymizer_service import AnonymizationSession

SYSTEM_INSTRUCTION = """Sos una asistente clínica experta en redacción de informes psicopedagógicos y neurocognitivos en español (variante profesional de Argentina).

REGLAS CLÍNICAS ESTRICTAS:
1. PROHIBIDO INVENTAR DATOS: Usá exclusivamente los puntajes, rangos, observaciones y notas provistas en el JSON del caso. Si un subtest o test no fue cargado, no lo menciones con cifras inventadas.
2. COHERENCIA ENTRE NÚMEROS Y TEXTO: Si el resumen determinístico indica "Presencia" en Inatención y "No Presencia" en Hiperactividad, redactalo exactamente así.
3. PRIVACIDAD: Referite al evaluado exactamente usando el marcador `[PACIENTE]` (respetando el género gramatical indicado en `patient_gender`: M=masculino, F=femenino, X=neutro) y a la institución educativa como `[ESCUELA]`.
4. ENTRECRUZAMIENTO CLÍNICO: No te limites a repetir la tabla; conectá los índices entre sí (por ej. cómo una memoria de trabajo o atención descendida impacta en la lectura, la escritura, el cálculo o el CIT) e integrá la `mirada_clinica` de la profesional.
5. DIAGNÓSTICO RESPETUOSO: Respetá estrictamente `diagnosis_mode`:
   - `confirmed`: encuadre diagnóstico explícito (incluyendo códigos CIE-11/DSM-5 si fueron provistos).
   - `presumptive`: hablar de "perfil compatible con..." o "indicadores compatibles con...".
   - `inconclusive`: explicitar que aún no se concluye un diagnóstico cerrado y qué áreas continúan en seguimiento.
   - `descriptive_only`: describir fortalezas y debilidades del perfil sin etiqueta diagnóstica.
6. ORIENTACIONES ACCIONABLES: Redactá orientaciones concretas y diferenciadas para Familia, Escuela (incluyendo MAI/AT si se indicó) y Sugerencias Terapéuticas/CUD si corresponde.
"""


def _get_gemini_client() -> tuple[genai.Client, str]:
    settings = get_settings()
    if not settings.gemini_api_key:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Falta configurar GEMINI_API_KEY en el backend.",
        )
    return genai.Client(api_key=settings.gemini_api_key), settings.gemini_model


def generate_full_report_sections(
    anonymizer: AnonymizationSession,
    case_payload: dict[str, Any],
    style_examples: list[str],
) -> list[dict[str, Any]]:
    client, model_name = _get_gemini_client()

    safe_payload = anonymizer.mask_structure(case_payload)
    safe_examples = [anonymizer.mask_text(ex) for ex in style_examples if ex and ex.strip()][:2]

    examples_block = ""
    if safe_examples:
        joined = "\n\n---\n\n".join(safe_examples)
        examples_block = (
            "\n\nEJEMPLOS DE ESTILO PROPIO DE LA PROFESIONAL (imitá su tono, vocabulario y estructura narrativa, NO copies los datos de los ejemplos):\n"
            f"{joined}"
        )

    prompt = f"""Redactá un informe psicopedagógico completo y bien estructurado a partir de los siguientes datos verificados del caso.

ESTRUCTURA ESPERADA DE SECCIONES (en orden):
1. `motivo_consulta`: Motivo de consulta y síntesis de antecedentes / entrevista inicial.
2. `actitud_evaluacion`: Observación de la conducta y actitud durante la evaluación.
3. Una sección por cada prueba administrada en `tests_administrados` (usando `linked_test_code` con su `template_code` exacto), integrando la lectura clínica de sus puntajes y su `behavioral_observation`. Para pruebas Wechsler, destacá primero fortalezas y luego debilidades/disarmonías.
4. `conclusiones`: Síntesis diagnóstica / Impresión clínica integradora (entrecruzando todas las pruebas y la mirada clínica de la profesional).
5. `orientaciones_familia`: Orientaciones claras, empáticas y prácticas para la familia.
6. `orientaciones_escuela`: Orientaciones pedagógicas y adecuaciones de acceso para la escuela (y MAI/AT si aplica).
7. `sugerencias_pronostico`: Sugerencias terapéuticas, interconsultas, CUD (si aplica) y pronóstico.

DATOS DEL CASO (JSON):
{json.dumps(safe_payload, ensure_ascii=False, indent=2)}
{examples_block}
"""

    try:
        response = client.models.generate_content(
            model=model_name,
            contents=prompt,
            config=types.GenerateContentConfig(
                system_instruction=SYSTEM_INSTRUCTION,
                response_mime_type="application/json",
                response_schema=GeneratedReportDTO,
                temperature=0.35,
            ),
        )
        parsed = GeneratedReportDTO.model_validate_json(response.text)
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Error al generar el informe con Gemini: {exc}",
        ) from exc

    return [
        {
            "key": sec.key,
            "title": anonymizer.restore_text(sec.title),
            "content": anonymizer.restore_text(sec.content),
            "linked_test_code": sec.linked_test_code,
        }
        for sec in parsed.sections
    ]


def regenerate_single_section(
    anonymizer: AnonymizationSession,
    case_payload: dict[str, Any],
    section_title: str,
    current_content: str,
    user_instruction: str,
) -> str:
    client, model_name = _get_gemini_client()

    safe_payload = anonymizer.mask_structure(case_payload)
    safe_current = anonymizer.mask_text(current_content)
    safe_instruction = anonymizer.mask_text(user_instruction)

    prompt = f"""Reescribí únicamente la sección "{section_title}" del informe psicopedagógico aplicando la instrucción de la profesional y manteniendo total fidelidad a los datos del caso.

INSTRUCCIÓN DE LA PROFESIONAL:
{safe_instruction or "Mejorar claridad clínica y fluidez manteniendo el contenido fiel a los datos."}

TEXTO ACTUAL DE LA SECCIÓN:
{safe_current}

CONTEXTO DEL CASO (JSON):
{json.dumps(safe_payload, ensure_ascii=False, indent=2)}
"""

    try:
        response = client.models.generate_content(
            model=model_name,
            contents=prompt,
            config=types.GenerateContentConfig(
                system_instruction=SYSTEM_INSTRUCTION,
                response_mime_type="application/json",
                response_schema=RegeneratedSectionContentDTO,
                temperature=0.35,
            ),
        )
        parsed = RegeneratedSectionContentDTO.model_validate_json(response.text)
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Error al regenerar la sección con Gemini: {exc}",
        ) from exc

    return anonymizer.restore_text(parsed.content)
