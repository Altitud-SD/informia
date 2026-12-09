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
    <ul className="space-y-2">
      {group.items.map((item) => {
        const entry = (rawScores[item.key] as PercentileScoreValue | undefined) ?? {};
        return (
          <li key={item.key} className="grid grid-cols-12 items-center gap-2 text-xs">
            <span className="col-span-5 font-medium text-slate-800">{item.label}</span>
            <input
              type="text"
              inputMode="decimal"
              aria-label={`${item.label} - ${firstPlaceholder}`}
              placeholder={firstPlaceholder}
              value={entry.raw ?? ""}
              onChange={(e) => onFieldChange(item.key, { ...entry, raw: e.target.value })}
              className="col-span-2 rounded-md border border-slate-300 px-2 py-1.5 text-xs"
            />
            <input
              type="text"
              inputMode="decimal"
              aria-label={`${item.label} - Percentil`}
              placeholder="Percentil"
              value={entry.percentile ?? ""}
              onChange={(e) => onFieldChange(item.key, { ...entry, percentile: e.target.value })}
              className="col-span-2 rounded-md border border-slate-300 px-2 py-1.5 text-xs"
            />
            <input
              type="text"
              aria-label={`${item.label} - Nota breve`}
              placeholder="Nota breve"
              value={entry.note ?? ""}
              onChange={(e) => onFieldChange(item.key, { ...entry, note: e.target.value })}
              className="col-span-3 rounded-md border border-slate-300 px-2 py-1.5 text-xs"
            />
          </li>
        );
      })}
    </ul>
  );
}
