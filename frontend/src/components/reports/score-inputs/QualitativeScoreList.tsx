"use client";

import { TextAreaField } from "@/components/ui/FormField";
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
              <TextAreaField
                label={item.label}
                rows={2}
                value={value}
                onChange={(e) => onFieldChange(item.key, { notes: e.target.value })}
                onVoiceChange={(next) => onFieldChange(item.key, { notes: next })}
                placeholder="Describí logros, errores frecuentes y apoyos necesarios..."
                textareaClassName="text-xs font-normal"
              />
            </li>
          );
        })}
      </ul>
    </div>
  );
}
