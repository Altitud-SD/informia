import { REPORT_STATUS_BADGE } from "@/constants/clinical";
import type { ReportStatus } from "@/types";

export function StatusBadge({ status }: { status: ReportStatus }) {
  const badge = REPORT_STATUS_BADGE[status] ?? REPORT_STATUS_BADGE.draft;
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${badge.classes}`}>
      {badge.label}
    </span>
  );
}
