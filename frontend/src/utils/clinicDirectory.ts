import { createClient } from "@/lib/supabase/client";
import type { Report } from "@/types";

export interface SavedClinic {
  name: string;
  address: string;
}

const GENERAL_CLINICS_KEY = "informia:saved_clinics";
const LEGACY_CLINICS_PREFIX = "informia:saved_clinics:";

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

function parseStoredClinics(raw: string | null): SavedClinic[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (entry): entry is SavedClinic =>
        typeof entry === "object" &&
        entry !== null &&
        typeof entry.name === "string" &&
        typeof entry.address === "string"
    );
  } catch {
    return [];
  }
}

export function loadSavedClinics(): SavedClinic[] {
  if (typeof window === "undefined") return [];
  const collected: SavedClinic[] = parseStoredClinics(
    window.localStorage.getItem(GENERAL_CLINICS_KEY)
  );

  // Migra entradas legacy guardadas por profesional hacia la lista general.
  const legacyKeys: string[] = [];
  for (let idx = 0; idx < window.localStorage.length; idx += 1) {
    const key = window.localStorage.key(idx);
    if (key && key.startsWith(LEGACY_CLINICS_PREFIX)) {
      legacyKeys.push(key);
      collected.push(...parseStoredClinics(window.localStorage.getItem(key)));
    }
  }

  const normalized = normalizeClinicsMap(collected);
  if (legacyKeys.length > 0) {
    window.localStorage.setItem(GENERAL_CLINICS_KEY, JSON.stringify(normalized));
    legacyKeys.forEach((key) => window.localStorage.removeItem(key));
  }
  return normalized;
}

function persistClinics(clinics: SavedClinic[]): SavedClinic[] {
  const normalized = normalizeClinicsMap(clinics);
  if (typeof window !== "undefined") {
    window.localStorage.setItem(GENERAL_CLINICS_KEY, JSON.stringify(normalized));
  }
  return normalized;
}

export function rememberClinic(name: string, address: string): SavedClinic[] {
  const trimmedName = name.trim();
  if (!trimmedName) return loadSavedClinics();
  const current = loadSavedClinics();
  return persistClinics([...current, { name: trimmedName, address: address.trim() }]);
}

export function mergeClinicsFromReports(reports: Report[]): SavedClinic[] {
  const fromLocal = loadSavedClinics();
  const fromReports: SavedClinic[] = reports
    .map((report) => ({
      name: (report.clinical_perception?.clinic_name ?? "").trim(),
      address: (report.clinical_perception?.clinic_address ?? "").trim(),
    }))
    .filter((clinic) => clinic.name.length > 0);
  return persistClinics([...fromLocal, ...fromReports]);
}

export async function fetchGeneralClinics(): Promise<SavedClinic[]> {
  const localClinics = loadSavedClinics();
  try {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("clinics")
      .select("name, address")
      .order("name", { ascending: true });
    if (error || !Array.isArray(data)) {
      return localClinics;
    }
    const remoteClinics: SavedClinic[] = data
      .filter(
        (row): row is { name: string; address: string | null } =>
          typeof row?.name === "string" && row.name.trim().length > 0
      )
      .map((row) => ({
        name: row.name.trim(),
        address: typeof row.address === "string" ? row.address.trim() : "",
      }));
    return persistClinics([...localClinics, ...remoteClinics]);
  } catch {
    return localClinics;
  }
}

export async function saveGeneralClinic(name: string, address: string): Promise<SavedClinic[]> {
  const trimmedName = name.trim();
  const trimmedAddress = address.trim();
  const updatedLocal = rememberClinic(trimmedName, trimmedAddress);
  if (!trimmedName) return updatedLocal;

  try {
    const supabase = createClient();
    await supabase.from("clinics").upsert(
      {
        name: trimmedName,
        name_key: trimmedName.toLowerCase(),
        address: trimmedAddress,
      },
      { onConflict: "name_key" }
    );
  } catch {
    // Si aún no se aplicó la migración de clinics, se conserva en caché local general.
  }

  return updatedLocal;
}

export async function syncClinicsFromReports(reports: Report[]): Promise<SavedClinic[]> {
  const mergedLocal = mergeClinicsFromReports(reports);
  const fromReports = mergedLocal.filter((clinic) => clinic.name.trim().length > 0);
  if (fromReports.length > 0) {
    try {
      const supabase = createClient();
      await supabase.from("clinics").upsert(
        fromReports.map((clinic) => ({
          name: clinic.name,
          name_key: clinic.name.toLowerCase(),
          address: clinic.address,
        })),
        { onConflict: "name_key", ignoreDuplicates: true }
      );
    } catch {
      // Ignorar si la tabla compartida aún no existe en Supabase.
    }
  }
  return fetchGeneralClinics();
}

export function findClinicAddress(clinics: SavedClinic[], clinicName: string): string | null {
  const normalizedTarget = clinicName.trim().toLowerCase();
  if (!normalizedTarget) return null;
  const match = clinics.find((clinic) => clinic.name.toLowerCase() === normalizedTarget);
  return match ? match.address : null;
}
