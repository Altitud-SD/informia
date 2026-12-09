"use client";

import type {
  QualitativeScoreValue,
  TestRawScoresMap,
  TestRawScoreValue,
  TestTemplateGroup,
} from "@/types";

export function QualitativeScoreList({
  group,
  rawScores,
  onFieldChange,
}: {
  group: TestTemplateGroup;
  rawScores: TestRawScoresMap;
  onFieldChange: (key: string, value: TestRawScoreValue) => void;
}) {
  return (
    <ul className="space-y-3">
      {group.items.map((item) => {
        const rawValue = rawScores[item.key];
        const value =
          typeof rawValue === "string"
            ? rawValue
            : ((rawValue as QualitativeScoreValue | undefined)?.notes ?? "");

        return (
          <li key={item.key}>
            <label className="block text-xs font-medium text-slate-700">
              <span>{item.label}</span>
              <textarea
                rows={2}
                value={value}
                onChange={(e) => onFieldChange(item.key, { notes: e.target.value })}
                placeholder="Describí logros, errores frecuentes y apoyos necesarios..."
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-normal focus:border-brand-600 focus:outline-none"
              />
            </label>
          </li>
        );
      })}
    </ul>
  );
}
