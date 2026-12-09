"use client";

import { AlertBanner } from "@/components/ui/AlertBanner";
import { CatalogProvider } from "@/context/CatalogContext";
import { ReportWorkflowProvider } from "@/context/ReportWorkflowContext";
import { useReportWorkspace } from "@/hooks/useReportWorkspace";
import { WorkspaceLayout } from "@/layouts/WorkspaceLayout";
import type { Patient, Report, ReportTestResult, ReportWorkflowStep } from "@/types";
import { StepClinicalPerception } from "./steps/StepClinicalPerception";
import { StepGeneralInfo } from "./steps/StepGeneralInfo";
import { StepReportEditor } from "./steps/StepReportEditor";
import { StepTestsBattery } from "./steps/StepTestsBattery";
import { WorkspaceHeader } from "./WorkspaceHeader";
import { WorkspaceStepNav } from "./WorkspaceStepNav";

const STEP_COMPONENTS: Record<ReportWorkflowStep, React.ComponentType> = {
  1: StepGeneralInfo,
  2: StepTestsBattery,
  3: StepClinicalPerception,
  4: StepReportEditor,
};

function ReportWorkspaceContent() {
  const { step, feedback, clearFeedback } = useReportWorkspace();
  const ActiveStepComponent = STEP_COMPONENTS[step];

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
