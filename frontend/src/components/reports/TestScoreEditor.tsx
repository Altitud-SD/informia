"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, Trash2 } from "lucide-react";
import { AlertBanner } from "@/components/ui/AlertBanner";
import { CardArticle } from "@/components/ui/Card";
import { TextAreaField } from "@/components/ui/FormField";
import { FREE_TEXT_PRIVACY_HINT } from "@/constants/clinical";
import { useTestCatalog } from "@/hooks/useTestCatalog";
import type {
  ReportTestResult,
  TestRawScoreValue,
  TestTemplateGroup,
} from "@/types";
import { CutoffScoreList } from "./score-inputs/CutoffScoreList";
import { DualCheckScoreTable } from "./score-inputs/DualCheckScoreTable";
import { PercentileScoreList } from "./score-inputs/PercentileScoreList";
import { QualitativeScoreList } from "./score-inputs/QualitativeScoreList";
import { ScalarScoreGrid } from "./score-inputs/ScalarScoreGrid";
import { TestAnalysisSummary } from "./score-inputs/TestAnalysisSummary";

export function TestScoreEditor({
  testResult,
  onChange,
  onDelete,
}: {
  testResult: ReportTestResult;
  onChange: (updated: ReportTestResult) => void;
  onDelete: () => void;
}) {
  const { getByCode } = useTestCatalog();
  const template = getByCode(testResult.template_code);
  const [expanded, setExpanded] = useState(true);

  if (!template) {
    return (
      <AlertBanner
        variant="error"
        message="Este test no se encuentra disponible en este momento."
      />
    );
  }

  const rawScores = testResult.raw_scores || {};
  const variants = template.variants ?? [];
  const groups = template.groups ?? [];

  function setFieldValue(key: string, value: TestRawScoreValue) {
    onChange({
      ...testResult,
      raw_scores: {
        ...rawScores,
        [key]: value,
      },
    });
  }

  function renderGroupInputs(group: TestTemplateGroup) {
    switch (group.score_kind) {
      case "dual_check":
        return (
          <DualCheckScoreTable
            group={group}
            variant={testResult.variant}
            rawScores={rawScores}
            onFieldChange={setFieldValue}
          />
        );
      case "qualitative":
        return (
          <QualitativeScoreList
            group={group}
            rawScores={rawScores}
            onFieldChange={setFieldValue}
          />
        );
      case "cutoff":
        return (
          <CutoffScoreList
            group={group}
            rawScores={rawScores}
            onFieldChange={setFieldValue}
          />
        );
      case "raw_and_percentile":
      case "composite_and_percentile":
        return (
          <PercentileScoreList
            group={group}
            isComposite={group.score_kind === "composite_and_percentile"}
            rawScores={rawScores}
            onFieldChange={setFieldValue}
          />
        );
      default:
        return (
          <ScalarScoreGrid
            group={group}
            rawScores={rawScores}
            onFieldChange={setFieldValue}
          />
        );
    }
  }

  return (
    <CardArticle>
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line-subtle px-4 py-3">
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded((prev) => !prev)}
          className="inline-flex min-h-[36px] items-center gap-2 rounded-md px-1 text-left"
        >
          {expanded ? (
            <ChevronUp className="h-4 w-4 text-ink-muted" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4 text-ink-muted" aria-hidden="true" />
          )}
          <h3 className="text-sm font-bold text-ink">
            {template.short_name}
            {testResult.variant ? ` — ${testResult.variant}` : ""}
          </h3>
        </button>

        <div className="flex items-center gap-2">
          {variants.length > 0 && (
            <select
              aria-label={`Variante de ${template.short_name}`}
              value={testResult.variant ?? variants[0]}
              onChange={(e) => onChange({ ...testResult, variant: e.target.value })}
              className="min-h-[36px] rounded-md border border-line-subtle bg-surface-hover px-2 py-1 text-xs text-ink-secondary"
            >
              {variants.map((variant) => (
                <option key={variant} value={variant}>
                  {variant}
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={onDelete}
            aria-label={`Quitar ${template.short_name}`}
            title="Quitar test"
            className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-md text-ink-muted transition hover:bg-danger-bg hover:text-danger-ink"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </header>

      {expanded && (
        <div className="space-y-5 p-4">
          {groups.map((group) => (
            <fieldset key={group.id} className="space-y-2">
              <legend className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                {group.label}
              </legend>
              {renderGroupInputs(group)}
            </fieldset>
          ))}

          <TextAreaField
            label="Observación clínica puntual durante esta prueba"
            rows={2}
            value={testResult.behavioral_observation ?? ""}
            onChange={(e) =>
              onChange({ ...testResult, behavioral_observation: e.target.value })
            }
            onVoiceChange={(next) =>
              onChange({ ...testResult, behavioral_observation: next })
            }
            hint={FREE_TEXT_PRIVACY_HINT}
            placeholder="Ej. Se fatigó hacia el final, necesitó repetición de consignas, impulsivo en ítems visuales..."
            textareaClassName="text-xs"
          />

          <TestAnalysisSummary analysis={testResult.computed_analysis} />
        </div>
      )}
    </CardArticle>
  );
}
