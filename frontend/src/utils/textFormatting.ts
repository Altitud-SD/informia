export function formatPersonNamePart(value: string): string {
  return value
    .toLocaleLowerCase("es-AR")
    .replace(/(^|\s)([\p{L}])/gu, (_match, leading: string, char: string) => {
      return `${leading}${char.toLocaleUpperCase("es-AR")}`;
    });
}

export function capitalizeFirstLetter(value: string): string {
  if (!value) return value;
  return value.replace(/^(\s*)([\p{L}])/u, (_match, spaces: string, char: string) => {
    return `${spaces}${char.toLocaleUpperCase("es-AR")}`;
  });
}

export function splitFullName(fullName: string): { firstName: string; lastName: string } {
  const cleaned = fullName.trim().replace(/\s+/g, " ");
  if (!cleaned) return { firstName: "", lastName: "" };
  const lastSpaceIndex = cleaned.lastIndexOf(" ");
  if (lastSpaceIndex === -1) {
    return { firstName: cleaned, lastName: "" };
  }
  return {
    firstName: cleaned.slice(0, lastSpaceIndex),
    lastName: cleaned.slice(lastSpaceIndex + 1),
  };
}
