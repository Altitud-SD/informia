"use client";

import type {
  DualCheckScoreValue,
  TestRawScoresMap,
  TestRawScoreValue,
  TestTemplateGroup,
} from "@/types";

export function DualCheckScoreTable({
  group,
  variant,
  rawScores,
  onFieldChange,
}: {
  group: TestTemplateGroup;
  variant: string | null;
  rawScores: TestRawScoresMap;
  onFieldChange: (key: string, value: TestRawScoreValue) => void;
}) {
  const presentLabel = variant?.toLowerCase().includes("young") ? "Actual" : "Adultez";

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[360px] text-left text-xs">
        <thead>
          <tr className="border-b border-line-subtle text-ink-muted">
            <th scope="col" className="py-2 pr-3 font-semibold">
              Criterio
            </th>
            <th scope="col" className="w-20 py-2 text-center font-semibold">
              {presentLabel}
            </th>
            <th scope="col" className="w-20 py-2 text-center font-semibold">
              Infancia
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line-subtle">
          {group.items.map((item) => {
            const entry = (rawScores[item.key] as DualCheckScoreValue | undefined) ?? {};
            return (
              <tr key={item.key}>
                <td className="py-2 pr-3 text-ink">{item.label}</td>
                <td className="py-2 text-center">
                  <input
                    type="checkbox"
                    aria-label={`${item.label} - ${presentLabel}`}
                    checked={Boolean(entry.adultez)}
                    onChange={(e) =>
                      onFieldChange(item.key, { ...entry, adultez: e.target.checked })
                    }
                    className="h-5 w-5 accent-brand-primary sm:h-4 sm:w-4"
                  />
                </td>
                <td className="py-2 text-center">
                  <input
                    type="checkbox"
                    aria-label={`${item.label} - Infancia`}
                    checked={Boolean(entry.infancia)}
                    onChange={(e) =>
                      onFieldChange(item.key, { ...entry, infancia: e.target.checked })
                    }
                    className="h-5 w-5 accent-brand-primary sm:h-4 sm:w-4"
                  />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
