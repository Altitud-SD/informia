import type { Report } from "@/types";

export interface SavedClinic {
  name: string;
  address: string;
}

function savedClinicsKey(userId: string): string {
  return `informia:saved_clinics:${userId}`;
}

function normalizeClinicsMap(items: SavedClinic[]): SavedClinic[] {
  const byKey = new Map<string, SavedClinic>();
  for (const item of items) {
    const trimmedName = item.name.trim();
    if (!trimmedName) continue;
    const key = trimmedName.toLowerCase();
    const trimmedAddress = item.address.trim();
    const existing = byKey.get(key);
    if (!existing) {
      byKey.set(key, { name: trimmedName, address: trimmedAddress });
    } else if (trimmedAddress) {
      byKey.set(key, { name: trimmedName, address: trimmedAddress });
    }
  }
  return Array.from(byKey.values()).sort((a, b) => a.name.localeCompare(b.name, "es"));
}

export function loadSavedClinics(userId: string): SavedClinic[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(savedClinicsKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return normalizeClinicsMap(
      parsed.filter(
        (entry): entry is SavedClinic =>
          typeof entry === "object" &&
          entry !== null &&
          typeof entry.name === "string" &&
          typeof entry.address === "string"
      )
    );
  } catch {
    return [];
  }
}

function persistClinics(userId: string, clinics: SavedClinic[]): SavedClinic[] {
  const normalized = normalizeClinicsMap(clinics);
  if (typeof window !== "undefined") {
    window.localStorage.setItem(savedClinicsKey(userId), JSON.stringify(normalized));
  }
  return normalized;
}

export function rememberClinic(userId: string, name: string, address: string): SavedClinic[] {
  const trimmedName = name.trim();
  if (!trimmedName) return loadSavedClinics(userId);
  const current = loadSavedClinics(userId);
  return persistClinics(userId, [...current, { name: trimmedName, address: address.trim() }]);
}

export function mergeClinicsFromReports(userId: string, reports: Report[]): SavedClinic[] {
  const fromLocal = loadSavedClinics(userId);
  const fromReports: SavedClinic[] = reports
    .map((report) => ({
      name: (report.clinical_perception?.clinic_name ?? "").trim(),
      address: (report.clinical_perception?.clinic_address ?? "").trim(),
    }))
    .filter((clinic) => clinic.name.length > 0);
  return persistClinics(userId, [...fromLocal, ...fromReports]);
}

export function findClinicAddress(clinics: SavedClinic[], clinicName: string): string | null {
  const normalizedTarget = clinicName.trim().toLowerCase();
  if (!normalizedTarget) return null;
  const match = clinics.find((clinic) => clinic.name.toLowerCase() === normalizedTarget);
  return match ? match.address : null;
}
