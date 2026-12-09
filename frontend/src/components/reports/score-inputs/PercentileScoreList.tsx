"use client";

import type {
  PercentileScoreValue,
  TestRawScoresMap,
  TestRawScoreValue,
  TestTemplateGroup,
} from "@/types";

export function PercentileScoreList({
  group,
  isComposite,
  rawScores,
  onFieldChange,
}: {
  group: TestTemplateGroup;
  isComposite: boolean;
  rawScores: TestRawScoresMap;
  onFieldChange: (key: string, value: TestRawScoreValue) => void;
}) {
  const firstPlaceholder = isComposite ? "Estándar" : "Bruto";

  return (
    <ul className="space-y-2.5">
      {group.items.map((item) => {
        const entry = (rawScores[item.key] as PercentileScoreValue | undefined) ?? {};
        return (
          <li
            key={item.key}
            className="grid grid-cols-1 gap-2 rounded-lg border border-line-subtle bg-surface-hover p-2.5 text-xs sm:grid-cols-12 sm:items-center sm:border-0 sm:bg-transparent sm:p-0"
          >
            <span className="font-semibold text-ink sm:col-span-5">{item.label}</span>
            <div className="grid grid-cols-2 gap-2 sm:col-span-4">
              <input
                type="text"
                inputMode="decimal"
                aria-label={`${item.label} - ${firstPlaceholder}`}
                placeholder={firstPlaceholder}
                value={entry.raw ?? ""}
                onChange={(e) => onFieldChange(item.key, { ...entry, raw: e.target.value })}
                className="min-h-[36px] rounded-md border border-line bg-surface px-2 py-1.5 text-xs text-ink placeholder:text-ink-muted focus:border-brand-600 focus-visible:ring-2 focus-visible:ring-focus-ring"
              />
              <input
                type="text"
                inputMode="decimal"
                aria-label={`${item.label} - Percentil`}
                placeholder="Percentil"
                value={entry.percentile ?? ""}
                onChange={(e) =>
                  onFieldChange(item.key, { ...entry, percentile: e.target.value })
                }
                className="min-h-[36px] rounded-md border border-line bg-surface px-2 py-1.5 text-xs text-ink placeholder:text-ink-muted focus:border-brand-600 focus-visible:ring-2 focus-visible:ring-focus-ring"
              />
            </div>
            <input
              type="text"
              aria-label={`${item.label} - Nota breve`}
              placeholder="Nota breve"
              value={entry.note ?? ""}
              onChange={(e) => onFieldChange(item.key, { ...entry, note: e.target.value })}
              className="min-h-[36px] rounded-md border border-line bg-surface px-2 py-1.5 text-xs text-ink placeholder:text-ink-muted focus:border-brand-600 focus-visible:ring-2 focus-visible:ring-focus-ring sm:col-span-3"
            />
          </li>
        );
      })}
    </ul>
  );
}
