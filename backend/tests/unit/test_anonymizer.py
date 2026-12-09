from app.domain.models import Patient, ProfessionalProfile
from app.domain.services.anonymizer import AnonymizationSession


def test_anonymizer_masks_accent_variants_and_restores_cleanly(
    sample_patient: Patient,
    sample_profile: ProfessionalProfile,
):
    session = AnonymizationSession.from_patient_and_profile(sample_patient, sample_profile)
    raw = (
        "Rodrigo Alcaraz concurre al Instituto Pellegrini. "
        "Evaluado por Lic. Claudia Fontana. Rodrigo se fatiga."
    )
    masked = session.mask_text(raw)
    assert "Rodrigo" not in masked
    assert "Alcaraz" not in masked
    assert "Instituto Pellegrini" not in masked
    assert "Lic. Claudia Fontana" not in masked
    assert "[PACIENTE]" in masked
    assert "[ESCUELA]" in masked
    assert "[PROFESIONAL]" in masked

    norm = session.mask_text("Rodrigo Rodrigo")
    assert norm == "[PACIENTE]"

    restored = session.restore_text(masked)
    assert "Rodrigo" in restored
    assert "Instituto Pellegrini" in restored
    assert "Lic. Claudia Fontana" in restored


def test_anonymizer_masks_nested_structures_and_handles_empty_inputs():
    session = AnonymizationSession(
        patient_full_name="",
        patient_first_name="",
        school_name="",
        professional_name="",
    )
    assert session.mask_text("") == ""
    assert session.restore_text("") == ""
    assert session.restore_text("[PACIENTE] en [ESCUELA]") == "el/la paciente en la institución educativa"

    nested = {"text": "Texto libre", "items": ["Uno", 123, {"inner": "Dos"}]}
    assert session.mask_structure(nested) == nested
