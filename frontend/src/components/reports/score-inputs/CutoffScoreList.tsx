"use client";

import type {
  CutoffScoreValue,
  TestRawScoresMap,
  TestRawScoreValue,
  TestTemplateGroup,
} from "@/types";

export function CutoffScoreList({
  group,
  rawScores,
  onFieldChange,
}: {
  group: TestTemplateGroup;
  rawScores: TestRawScoresMap;
  onFieldChange: (key: string, value: TestRawScoreValue) => void;
}) {
  return (
    <ul className="space-y-2.5">
      {group.items.map((item) => {
        const entry = (rawScores[item.key] as CutoffScoreValue | undefined) ?? {};
        const defaultCutoff = String(item.default_cutoff ?? "");

        return (
          <li
            key={item.key}
            className="grid grid-cols-1 gap-2 rounded-lg border border-line-subtle bg-surface-hover p-2.5 text-xs sm:grid-cols-12 sm:items-center sm:border-0 sm:bg-transparent sm:p-0"
          >
            <span className="font-semibold text-ink sm:col-span-6">{item.label}</span>
            <div className="grid grid-cols-2 gap-2 sm:col-span-6">
              <input
                type="text"
                inputMode="decimal"
                aria-label={`${item.label} - Puntuación directa`}
                placeholder="P. Directa"
                value={entry.score ?? ""}
                onChange={(e) =>
                  onFieldChange(item.key, {
                    score: e.target.value,
                    cutoff: entry.cutoff ?? defaultCutoff,
                  })
                }
                className="min-h-[36px] w-full rounded-md border border-line bg-surface px-2.5 py-1.5 text-xs text-ink placeholder:text-ink-muted focus:border-brand-600 focus-visible:ring-2 focus-visible:ring-focus-ring"
              />
              <input
                type="text"
                inputMode="decimal"
                aria-label={`${item.label} - Punto de corte`}
                placeholder={`Corte (${defaultCutoff})`}
                value={entry.cutoff ?? defaultCutoff}
                onChange={(e) =>
                  onFieldChange(item.key, {
                    score: entry.score ?? "",
                    cutoff: e.target.value,
                  })
                }
                className="min-h-[36px] w-full rounded-md border border-line bg-surface-subtle px-2.5 py-1.5 text-xs text-ink-secondary placeholder:text-ink-muted focus:border-brand-600 focus-visible:ring-2 focus-visible:ring-focus-ring"
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
