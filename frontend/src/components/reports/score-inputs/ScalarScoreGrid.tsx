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
            <label className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-1.5 text-xs">
              <span
                className={`truncate ${item.is_total ? "font-bold text-brand-900" : "text-slate-700"}`}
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
                  className="w-16 rounded-md border border-slate-300 bg-white px-2 py-1 text-center text-xs font-semibold focus:border-brand-600 focus:outline-none"
                />
                {item.max_score !== undefined && (
                  <span className="text-[11px] text-slate-400">/ {item.max_score}</span>
                )}
              </span>
            </label>
          </li>
        );
      })}
    </ul>
  );
}
