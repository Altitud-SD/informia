"use client";

import { Button } from "@/components/ui/Button";
import { CardSection } from "@/components/ui/Card";
import { TextAreaField, TextField } from "@/components/ui/FormField";
import { useReportWorkspace } from "@/hooks/useReportWorkspace";

export function StepGeneralInfo() {
  const { report, updateReportField, saveAll, setStep } = useReportWorkspace();

  function handleContinue() {
    void saveAll(false);
    setStep(2);
  }

  return (
    <CardSection className="space-y-4">
      <header>
        <h2 className="text-base font-bold text-ink">Datos generales, anamnesis y conducta</h2>
      </header>

      <fieldset className="space-y-4">
        <legend className="sr-only">Información general de la evaluación</legend>

        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Título del informe"
            type="text"
            value={report.report_title}
            onChange={(e) => updateReportField("report_title", e.target.value)}
          />
          <TextField
            label="Fecha de evaluación"
            type="date"
            value={report.evaluation_date}
            onChange={(e) => updateReportField("evaluation_date", e.target.value)}
          />
          <TextField
            label="Escolaridad / Ocupación actual"
            type="text"
            value={report.education_snapshot}
            onChange={(e) => updateReportField("education_snapshot", e.target.value)}
            placeholder="Ej. 2° Año Nivel Secundario"
          />
          <TextField
            label="Derivado / Solicitado por"
            type="text"
            value={report.referral_source}
            onChange={(e) => updateReportField("referral_source", e.target.value)}
            placeholder="Ej. A pedido de la familia y neurólogo tratante"
          />
        </div>

        <TextAreaField
          label="Motivo de consulta y notas en bruto de entrevista inicial / anamnesis"
          rows={5}
          value={report.reason_for_consultation}
          onChange={(e) => updateReportField("reason_for_consultation", e.target.value)}
          placeholder="Pegá o escribí acá lo referido por padres/escuela/paciente, diagnósticos previos, historia escolar..."
        />

        <TextAreaField
          label="Observación de la conducta y actitud ante la evaluación"
          rows={4}
          value={report.attitude_during_eval}
          onChange={(e) => updateReportField("attitude_during_eval", e.target.value)}
          placeholder="Ej. Ingresa sin dificultad, vínculo afectivo positivo, atención lábil, requiere redireccionamiento..."
        />
      </fieldset>

      <footer className="flex justify-end pt-2">
        <Button size="lg" onClick={handleContinue}>
          Continuar a Batería de Tests
        </Button>
      </footer>
    </CardSection>
  );
}
