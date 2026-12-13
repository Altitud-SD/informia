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
    <div className="space-y-2.5">
      <p className="text-[11px] text-ink-muted">
        Evitá incluir nombres propios o datos personales en estas observaciones; usá roles genéricos o
        iniciales.
      </p>
      <ul className="space-y-3">
        {group.items.map((item) => {
          const rawValue = rawScores[item.key];
          const value =
            typeof rawValue === "string"
              ? rawValue
              : ((rawValue as QualitativeScoreValue | undefined)?.notes ?? "");

          return (
            <li key={item.key}>
              <label className="block text-xs font-semibold text-ink-secondary">
                <span>{item.label}</span>
                <textarea
                  rows={2}
                  value={value}
                  onChange={(e) => onFieldChange(item.key, { notes: e.target.value })}
                  placeholder="Describí logros, errores frecuentes y apoyos necesarios..."
                  className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 text-xs font-normal text-ink placeholder:text-ink-muted transition focus:border-brand-600 focus-visible:ring-2 focus-visible:ring-focus-ring"
                />
              </label>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
