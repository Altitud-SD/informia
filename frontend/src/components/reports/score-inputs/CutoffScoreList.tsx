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
    <ul className="space-y-2">
      {group.items.map((item) => {
        const entry = (rawScores[item.key] as CutoffScoreValue | undefined) ?? {};
        const defaultCutoff = String(item.default_cutoff ?? "");

        return (
          <li key={item.key} className="grid grid-cols-12 items-center gap-2 text-xs">
            <span className="col-span-6 font-medium text-slate-800">{item.label}</span>
            <div className="col-span-3">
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
                className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-xs"
              />
            </div>
            <div className="col-span-3">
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
                className="w-full rounded-md border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-600"
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
