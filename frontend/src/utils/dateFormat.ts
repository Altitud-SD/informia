export function formatDisplayDate(isoDate: string | null | undefined): string {
  if (!isoDate) return "";
  const [year, month, day] = isoDate.split("T")[0].split("-");
  if (!year || !month || !day) return isoDate;
  return `${day}/${month}/${year}`;
}

export function getTodayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}
