"use client";

import { AlertBanner } from "@/components/ui/AlertBanner";
import { CatalogProvider } from "@/context/CatalogContext";
import { ReportWorkflowProvider } from "@/context/ReportWorkflowContext";
import { useReportWorkspace } from "@/hooks/useReportWorkspace";
import { WorkspaceLayout } from "@/layouts/WorkspaceLayout";
import type { Patient, Report, ReportTestResult, ReportWorkflowStep } from "@/types";
import { StepClinicalPerception } from "./steps/StepClinicalPerception";
import { StepEvolutiveClinical } from "./steps/StepEvolutiveClinical";
import { StepGeneralInfo } from "./steps/StepGeneralInfo";
import { StepReportEditor } from "./steps/StepReportEditor";
import { StepTestsBattery } from "./steps/StepTestsBattery";
import { WorkspaceHeader } from "./WorkspaceHeader";
import { WorkspaceStepNav } from "./WorkspaceStepNav";

const TEST_STEP_COMPONENTS: Record<ReportWorkflowStep, React.ComponentType> = {
  1: StepGeneralInfo,
  2: StepTestsBattery,
  3: StepClinicalPerception,
  4: StepReportEditor,
};

const EVOLUTIVE_STEP_COMPONENTS: Record<ReportWorkflowStep, React.ComponentType> = {
  1: StepGeneralInfo,
  2: StepEvolutiveClinical,
  3: StepReportEditor,
  4: StepReportEditor,
};

function ReportWorkspaceContent() {
  const { step, report, feedback, clearFeedback } = useReportWorkspace();
  const isEvolutive = report.clinical_perception.report_type === "evolutive";
  const stepMap = isEvolutive ? EVOLUTIVE_STEP_COMPONENTS : TEST_STEP_COMPONENTS;
  const ActiveStepComponent = stepMap[step];

  return (
    <WorkspaceLayout
      header={<WorkspaceHeader />}
      navigation={<WorkspaceStepNav />}
      alert={
        feedback ? (
          <AlertBanner
            variant={feedback.variant}
            message={feedback.text}
            onDismiss={clearFeedback}
            className="border-2 py-3 font-semibold shadow-md"
          />
        ) : undefined
      }
    >
      <ActiveStepComponent />
    </WorkspaceLayout>
  );
}

export function ReportWorkspace({
  userId,
  initialReport,
  patient,
  initialTestResults,
}: {
  userId: string;
  initialReport: Report;
  patient: Patient;
  initialTestResults: ReportTestResult[];
}) {
  return (
    <CatalogProvider>
      <ReportWorkflowProvider
        userId={userId}
        initialReport={initialReport}
        patient={patient}
        initialTestResults={initialTestResults}
      >
        <ReportWorkspaceContent />
      </ReportWorkflowProvider>
    </CatalogProvider>
  );
}
