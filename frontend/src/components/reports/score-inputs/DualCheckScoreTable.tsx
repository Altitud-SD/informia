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
      <table className="w-full text-left text-xs">
        <thead>
          <tr className="border-b border-slate-200 text-slate-500">
            <th scope="col" className="py-1.5 pr-3">
              Criterio
            </th>
            <th scope="col" className="w-20 py-1.5 text-center">
              {presentLabel}
            </th>
            <th scope="col" className="w-20 py-1.5 text-center">
              Infancia
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {group.items.map((item) => {
            const entry = (rawScores[item.key] as DualCheckScoreValue | undefined) ?? {};
            return (
              <tr key={item.key}>
                <td className="py-1.5 pr-3 text-slate-800">{item.label}</td>
                <td className="py-1.5 text-center">
                  <input
                    type="checkbox"
                    aria-label={`${item.label} - ${presentLabel}`}
                    checked={Boolean(entry.adultez)}
                    onChange={(e) =>
                      onFieldChange(item.key, { ...entry, adultez: e.target.checked })
                    }
                    className="h-4 w-4 accent-brand-700"
                  />
                </td>
                <td className="py-1.5 text-center">
                  <input
                    type="checkbox"
                    aria-label={`${item.label} - Infancia`}
                    checked={Boolean(entry.infancia)}
                    onChange={(e) =>
                      onFieldChange(item.key, { ...entry, infancia: e.target.checked })
                    }
                    className="h-4 w-4 accent-brand-700"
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
