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
