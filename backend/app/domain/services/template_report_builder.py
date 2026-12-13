import re

from app.domain.models import CaseSnapshot, DiagnosisMode, ReportSection, TestTemplate


_DIAGNOSIS_PREFIX: dict[DiagnosisMode, str] = {
    DiagnosisMode.CONFIRMED: "Encuadre diagnóstico:",
    DiagnosisMode.PRESUMPTIVE: "Perfil compatible con:",
    DiagnosisMode.INCONCLUSIVE: "Seguimiento diagnóstico:",
    DiagnosisMode.DESCRIPTIVE_ONLY: "Síntesis descriptiva del perfil:",
}

_SECTION_HEADING_PATTERNS: tuple[tuple[str, re.Pattern[str]], ...] = (
    ("motivo_consulta", re.compile(r"^\s*(?:motivo\s+de\s+consulta(?:\s+y\s+anamnesis)?)\s*[:.]?\s*$", re.IGNORECASE)),
    ("actitud_evaluacion", re.compile(r"^\s*(?:actitud(?:\s+y\s+conducta)?(?:\s+ante\s+la\s+evaluaci[oó]n)?|observaci[oó]n\s+de\s+la\s+conducta)\s*[:.]?\s*$", re.IGNORECASE)),
    ("conclusiones_clinicas", re.compile(r"^\s*(?:conclusiones(?:\s+e\s+impresi[oó]n\s+diagn[oó]stica)?|s[ií]ntesis\s+diagn[oó]stica|impresi[oó]n\s+cl[ií]nica)\s*[:.]?\s*$", re.IGNORECASE)),
    ("orientaciones_familia", re.compile(r"^\s*(?:orientaciones\s+(?:a|para)\s+la\s+familia|sugerencias\s+familiares)\s*[:.]?\s*$", re.IGNORECASE)),
    ("orientaciones_escuela", re.compile(r"^\s*(?:orientaciones\s+(?:a|para)\s+la\s+escuela(?:\s*/\s*instituci[oó]n)?|sugerencias\s+escolares)\s*[:.]?\s*$", re.IGNORECASE)),
    ("sugerencias_terapeuticas", re.compile(r"^\s*(?:sugerencias\s+terap[eé]uticas(?:\s+e\s+interconsultas)?|tratamientos\s+sugeridos|derivaciones)\s*[:.]?\s*$", re.IGNORECASE)),
)


def _extract_reference_titles(style_examples: list[str]) -> dict[str, str]:
    discovered: dict[str, str] = {}
    for example in style_examples:
        for raw_line in example.splitlines():
            clean = raw_line.strip(" :-\t")
            if not clean or len(clean) > 70:
                continue
            for section_key, pattern in _SECTION_HEADING_PATTERNS:
                if section_key not in discovered and pattern.match(clean):
                    discovered[section_key] = clean.title() if clean.isupper() else clean
    return discovered


class TemplateReportBuilder:
    def build(
        self,
        case: CaseSnapshot,
        templates_by_code: dict[str, TestTemplate],
        style_examples: list[str],
        age_str: str,
    ) -> list[ReportSection]:
        ref_titles = _extract_reference_titles(style_examples)
        pronoun = case.patient_first_name or case.patient_full_name or "el/la paciente"
        sections: list[ReportSection] = []

        motivo_parts: list[str] = []
        if case.referral_source.strip():
            motivo_parts.append(f"Evaluación psicopedagógica realizada {case.referral_source.strip()}.")
        if case.reason_for_consultation.strip():
            motivo_parts.append(case.reason_for_consultation.strip())
        else:
            motivo_parts.append(
                f"Se realiza evaluación psicopedagógica integral de {pronoun} ({age_str}) para valorar su perfil cognitivo y de aprendizaje."
            )
        sections.append(
            ReportSection(
                key="motivo_consulta",
                title=ref_titles.get("motivo_consulta", "Motivo de consulta y anamnesis"),
                content="\n\n".join(motivo_parts),
            )
        )

        if case.attitude_during_eval.strip():
            sections.append(
                ReportSection(
                    key="actitud_evaluacion",
                    title=ref_titles.get("actitud_evaluacion", "Actitud y conducta ante la evaluación"),
                    content=case.attitude_during_eval.strip(),
                )
            )

        all_strengths: list[str] = []
        all_weaknesses: list[str] = []

        for tr in case.test_results:
            tpl = templates_by_code.get(tr.template_code)
            test_label = tpl.name if tpl else tr.template_code
            short_label = tpl.short_name if tpl else tr.template_code
            variant_suffix = f" ({tr.variant})" if tr.variant else ""
            analysis = tr.computed_analysis

            paragraphs: list[str] = []
            if analysis and analysis.summary_lines:
                paragraphs.append("\n".join(f"- {line}" for line in analysis.summary_lines))
            if analysis and analysis.strengths:
                all_strengths.extend(analysis.strengths[:4])
                paragraphs.append(
                    f"Áreas conservadas o destacadas: {', '.join(analysis.strengths[:4])}."
                )
            if analysis and analysis.weaknesses:
                all_weaknesses.extend(analysis.weaknesses[:5])
                paragraphs.append(
                    f"Áreas con descenso o necesidad de apoyo: {', '.join(analysis.weaknesses[:5])}."
                )
            if analysis and analysis.discrepancies:
                paragraphs.append("\n".join(analysis.discrepancies))
            if tr.behavioral_observation.strip():
                paragraphs.append(f"Observación cualitativa: {tr.behavioral_observation.strip()}")
            if not paragraphs:
                paragraphs.append(f"Se administró {test_label}{variant_suffix} conforme a consigna.")

            sections.append(
                ReportSection(
                    key=f"test_{tr.template_code}",
                    title=f"Análisis de resultados — {short_label}{variant_suffix}",
                    content="\n\n".join(paragraphs),
                    linked_test_code=tr.template_code,
                )
            )

        conclusion_lines: list[str] = []
        perception = case.clinical_perception
        if perception.hypotheses.strip():
            conclusion_lines.append(perception.hypotheses.strip())
        if perception.diagnostic_impression.strip():
            prefix = _DIAGNOSIS_PREFIX[perception.diagnosis_mode]
            codes_text = (
                f" ({', '.join(perception.diagnostic_codes)})"
                if perception.diagnostic_codes
                else ""
            )
            conclusion_lines.append(
                f"{prefix} {perception.diagnostic_impression.strip()}{codes_text}."
            )
        if all_strengths:
            conclusion_lines.append(
                f"- Fortalezas observadas en el perfil: {', '.join(dict.fromkeys(all_strengths[:6]))}."
            )
        if all_weaknesses:
            conclusion_lines.append(
                f"- Aspectos a fortalecer y acompañar: {', '.join(dict.fromkeys(all_weaknesses[:6]))}."
            )
        if not conclusion_lines:
            conclusion_lines.append(
                f"El perfil evaluado de {pronoun} requiere articulación conjunta entre familia, escuela y equipo terapéutico."
            )

        sections.append(
            ReportSection(
                key="conclusiones_clinicas",
                title=ref_titles.get("conclusiones_clinicas", "Conclusiones clínicas"),
                content="\n\n".join(conclusion_lines),
            )
        )

        family_lines: list[str] = []
        if perception.key_family_notes.strip():
            family_lines.append(perception.key_family_notes.strip())
        family_lines.extend(
            [
                "- Sostener rutinas predecibles y apoyos visuales para la organización diaria de tareas.",
                "- Reforzar logros cotidianos, evitando exigir tiempos prolongados sin pausas breves.",
            ]
        )
        sections.append(
            ReportSection(
                key="orientaciones_familia",
                title=ref_titles.get("orientaciones_familia", "Orientaciones a la familia"),
                content="\n".join(family_lines),
            )
        )

        school_lines: list[str] = []
        if perception.key_school_notes.strip():
            school_lines.append(perception.key_school_notes.strip())
        if perception.needs_mai:
            school_lines.append("- Evaluar acompañamiento con Maestra de Apoyo a la Inclusión (MAI).")
        if perception.needs_at:
            school_lines.append("- Considerar incorporación de Acompañante Terapéutico (AT) en el ámbito escolar.")
        school_lines.extend(
            [
                "- Fragmentar consignas en pasos breves y verificar comprensión antes de iniciar la actividad.",
                "- Brindar tiempo adicional en evaluaciones y ubicar en un sector con menores distractores.",
            ]
        )
        sections.append(
            ReportSection(
                key="orientaciones_escuela",
                title=ref_titles.get("orientaciones_escuela", "Orientaciones a la escuela"),
                content="\n".join(school_lines),
            )
        )

        therapy_lines: list[str] = []
        if perception.referrals:
            therapy_lines.append(
                f"- Se sugiere continuidad y/o interconsulta con: {', '.join(perception.referrals)}."
            )
        if perception.needs_cud:
            therapy_lines.append(
                "- Se sugiere evaluar tramitación de Certificado Único de Discapacidad (CUD) para garantizar cobertura de apoyos."
            )
        therapy_lines.append("- Se recomienda reevaluación evolutiva según criterio del equipo tratante.")
        sections.append(
            ReportSection(
                key="sugerencias_terapeuticas",
                title=ref_titles.get("sugerencias_terapeuticas", "Sugerencias terapéuticas"),
                content="\n".join(therapy_lines),
            )
        )

        return sections
