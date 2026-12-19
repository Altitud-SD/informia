import type { StyleDocumentKind } from "@/components/ui/DocumentTypeIcon";
import type { RawStyleExamples, ReportType, StyleExamplesByType } from "@/types";

export interface StyleFileMetadata {
  filename: string;
  kind: Exclude<StyleDocumentKind, "document">;
}

function includeSigDataKey(userId: string): string {
  return `informia:include_signature_data:${userId}`;
}

function styleFilesMetaKey(userId: string, reportType: ReportType): string {
  if (reportType === "tests") {
    return `informia:style_files_meta:${userId}`;
  }
  return `informia:style_files_meta:${reportType}:${userId}`;
}

export function normalizeStyleExamplesByType(
  raw: RawStyleExamples,
  slots = 3
): StyleExamplesByType {
  const pad = (items: string[] | undefined): string[] => {
    const next = [...(items ?? [])].slice(0, slots);
    while (next.length < slots) {
      next.push("");
    }
    return next;
  };

  if (Array.isArray(raw)) {
    return {
      tests: pad(raw),
      evolutive: pad([]),
    };
  }
  if (raw && typeof raw === "object") {
    return {
      tests: pad(raw.tests),
      evolutive: pad(raw.evolutive),
    };
  }
  return {
    tests: pad([]),
    evolutive: pad([]),
  };
}

export function getIncludeSignatureDataPreference(userId: string): boolean {
  if (typeof window === "undefined") return true;
  const stored = window.localStorage.getItem(includeSigDataKey(userId));
  if (stored === "false") return false;
  return true;
}

export function setIncludeSignatureDataPreference(userId: string, include: boolean): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(includeSigDataKey(userId), String(include));
}

export function getStyleFilesMetadata(
  userId: string,
  reportType: ReportType = "tests"
): Record<number, StyleFileMetadata> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(styleFilesMetaKey(userId, reportType));
    if (!raw) return {};
    return JSON.parse(raw) as Record<number, StyleFileMetadata>;
  } catch {
    return {};
  }
}

export function saveStyleFileMetadata(
  userId: string,
  reportType: ReportType,
  index: number,
  meta: StyleFileMetadata | null
): Record<number, StyleFileMetadata> {
  const current = getStyleFilesMetadata(userId, reportType);
  if (meta) {
    current[index] = meta;
  } else {
    delete current[index];
  }
  if (typeof window !== "undefined") {
    window.localStorage.setItem(styleFilesMetaKey(userId, reportType), JSON.stringify(current));
  }
  return current;
}

export function inferDocumentKind(filename: string): Exclude<StyleDocumentKind, "document"> {
  return filename.toLowerCase().endsWith(".pdf") ? "pdf" : "word";
}
