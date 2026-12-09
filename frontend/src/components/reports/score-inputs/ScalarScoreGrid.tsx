"use client";

import type { TestRawScoresMap, TestRawScoreValue, TestTemplateGroup } from "@/types";

export function ScalarScoreGrid({
  group,
  rawScores,
  onFieldChange,
}: {
  group: TestTemplateGroup;
  rawScores: TestRawScoresMap;
  onFieldChange: (key: string, value: TestRawScoreValue) => void;
}) {
  return (
    <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
      {group.items.map((item) => {
        const rawValue = rawScores[item.key];
        const value =
          typeof rawValue === "object" && rawValue !== null
            ? String((rawValue as Record<string, unknown>).score ?? "")
            : String(rawValue ?? "");

        return (
          <li key={item.key}>
            <label className="flex min-h-[42px] items-center justify-between gap-2 rounded-lg border border-line-subtle bg-surface-hover px-3 py-1.5 text-xs">
              <span
                className={`truncate ${
                  item.is_total ? "font-bold text-brand-soft-ink" : "font-medium text-ink-secondary"
                }`}
              >
                {item.label}
              </span>
              <span className="flex shrink-0 items-center gap-1">
                <input
                  type="text"
                  inputMode="decimal"
                  value={value}
                  onChange={(e) => onFieldChange(item.key, e.target.value)}
                  placeholder="—"
                  className="min-h-[32px] w-16 rounded-md border border-line bg-surface px-2 py-1 text-center text-xs font-semibold text-ink transition focus:border-brand-600 focus-visible:ring-2 focus-visible:ring-focus-ring"
                />
                {item.max_score !== undefined && (
                  <span className="text-[11px] font-medium text-ink-muted">
                    / {item.max_score}
                  </span>
                )}
              </span>
            </label>
          </li>
        );
      })}
    </ul>
  );
}
