const DNI_LINE_PREFIX = "DNI:";

export function extractPatientDni(notes: string | null | undefined): string {
  if (!notes) return "";
  const match = notes.match(/^DNI:\s*(.+)$/im);
  return match ? match[1].trim() : "";
}

export function mergePatientDniIntoNotes(
  existingNotes: string | null | undefined,
  dni: string
): string | null {
  const cleanedDni = dni.trim();
  const nonDniLines = (existingNotes ?? "")
    .split(/\r?\n/)
    .filter((line) => !/^DNI:\s*/i.test(line.trim()))
    .map((line) => line.trimEnd())
    .filter((line) => line.length > 0);

  if (cleanedDni) {
    nonDniLines.unshift(`${DNI_LINE_PREFIX}${cleanedDni}`);
  }

  return nonDniLines.length > 0 ? nonDniLines.join("\n") : null;
}
