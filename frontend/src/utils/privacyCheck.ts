const EMAIL_PATTERN = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/;
const PHONE_PATTERN = /(?:\+\d{1,3}[\s-]?)?(?:\(?\d{2,4}\)?[\s.-])\d{3,4}[\s.-]\d{4}\b/;
const FORMATTED_DNI_PATTERN = /\b\d{1,2}\.\d{3}\.\d{3}\b/;
const ADDRESS_PATTERN =
  /\b(?:calle|av\.?|avenida|pasaje|bulevar|bv\.?)\s+[A-ZÁÉÍÓÚÑa-záéíóúñ0-9.\s]{2,35}\s+\d{1,5}\b/i;
const PERSON_REF_PATTERN =
  /\b(?:Dr\.?|Dra\.?|Lic\.?|Prof\.?|madre|mam[aá]|padre|pap[aá]|abuel[oa]|herman[oa]|t[ií][oa]|tutor[a]?|docente|se[nñ]o|maestr[oa]|neur[oó]log[oa]|pediatra)\s+[A-ZÁÉÍÓÚÑ][a-záéíóúñ]{2,}\b/;

export function detectSensitiveNotePatterns(texts: Array<string | null | undefined>): string[] {
  const combined = texts
    .filter((value): value is string => typeof value === "string" && value.trim().length > 0)
    .join("\n");

  if (!combined) return [];

  const detected: string[] = [];
  if (EMAIL_PATTERN.test(combined)) detected.push("correo electrónico");
  if (PHONE_PATTERN.test(combined)) detected.push("teléfono");
  if (FORMATTED_DNI_PATTERN.test(combined)) detected.push("número de documento");
  if (ADDRESS_PATTERN.test(combined)) detected.push("dirección");
  if (PERSON_REF_PATTERN.test(combined)) detected.push("nombre propio asociado a un rol/título");
  return detected;
}
