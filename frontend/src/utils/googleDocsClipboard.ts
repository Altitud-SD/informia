import { fileToDataUrl, sanitizePastedHeaderHtml } from "@/utils/htmlSanitizer";
import type {
  Patient,
  ProfessionalProfile,
  Report,
  ReportTestResult,
  TestTemplate,
} from "@/types";

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function normalizeHeading(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/^[#*\-\d.\s]+/, "")
    .replace(/[:.*#\s]+$/, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function stripDuplicateLeadingTitle(text: string, forbiddenTitles: string[]): string {
  const forbidden = new Set(
    forbiddenTitles.map((t) => normalizeHeading(t)).filter((t) => t.length > 0)
  );
  const lines = text.split(/\r?\n/);
  while (lines.length > 0 && !lines[0].trim()) {
    lines.shift();
  }
  if (lines.length > 0 && forbidden.has(normalizeHeading(lines[0]))) {
    lines.shift();
  }
  return lines.join("\n");
}

function formatInlineBoldHtml(text: string): string {
  const parts = text.split("**");
  return parts
    .map((part, idx) => {
      if (!part) return "";
      const escaped = escapeHtml(part);
      return idx % 2 === 1 ? `<strong>${escaped}</strong>` : escaped;
    })
    .join("");
}

function renderSectionContentHtml(text: string, forbiddenTitles: string[]): string {
  const cleaned = stripDuplicateLeadingTitle(text, forbiddenTitles);
  const lines = cleaned.split(/\r?\n/);
  const blocks: string[] = [];
  let bulletItems: string[] = [];

  const flushBullets = () => {
    if (bulletItems.length === 0) return;
    blocks.push(
      `<ul style="margin:0 0 8pt 18pt;padding:0;font-family:Arial,sans-serif;font-size:10.5pt;color:#000000;">${bulletItems.join("")}</ul>`
    );
    bulletItems = [];
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;
    const isBullet = line.startsWith("- ") || line.startsWith("• ") || line.startsWith("* ");
    if (isBullet) {
      const itemText = line.slice(2).trim();
      bulletItems.push(
        `<li style="margin:0 0 3pt 0;line-height:1.15;">${formatInlineBoldHtml(itemText)}</li>`
      );
    } else {
      flushBullets();
      blocks.push(
        `<p style="margin:0 0 6pt 0;line-height:1.15;font-family:Arial,sans-serif;font-size:10.5pt;color:#000000;">${formatInlineBoldHtml(line)}</p>`
      );
    }
  }
  flushBullets();
  return blocks.join("");
}

function resolveTableColumns(
  sampleRow: Record<string, string>,
  variant: string | null
): { headers: string[]; keys: string[] } {
  if ("adultez" in sampleRow) {
    const currentCol = variant && variant.toLowerCase().includes("young") ? "Actual" : "Adultez";
    return { headers: ["Criterio", currentCol, "Infancia"], keys: ["label", "adultez", "infancia"] };
  }
  if ("cutoff" in sampleRow) {
    return {
      headers: ["Dimensión", "P. Directa", "Corte", "Categoría"],
      keys: ["label", "score", "cutoff", "category"],
    };
  }
  if ("percentile" in sampleRow) {
    return {
      headers: ["Indicador / Escala", "Puntaje", "Percentil", "Valoración"],
      keys: ["label", "raw", "percentile", "category"],
    };
  }
  if ("notes" in sampleRow) {
    return { headers: ["Área", "Observación Pedagógica"], keys: ["label", "notes"] };
  }
  return { headers: ["Índice / Subprueba", "Puntaje", "Nivel / Categoría"], keys: ["label", "score", "category"] };
}

function renderTestTableHtml(testResult: ReportTestResult, templateName: string): string {
  const rows = testResult.computed_analysis?.rows ?? [];
  if (rows.length === 0) return "";

  const heading = `Resultados: ${templateName}${testResult.variant ? ` (${testResult.variant})` : ""}`;
  const { headers, keys } = resolveTableColumns(rows[0], testResult.variant);

  const thCells = headers
    .map(
      (h) =>
        `<th style="border:1px solid #9ca3af;background-color:#e5e7eb;padding:4pt 6pt;text-align:left;font-family:Arial,sans-serif;font-size:9.5pt;font-weight:bold;color:#000000;">${escapeHtml(h)}</th>`
    )
    .join("");

  const bodyRows = rows
    .map((row, idx) => {
      const bg = idx % 2 === 1 ? "#f8fafc" : "#ffffff";
      const tds = keys
        .map(
          (k) =>
            `<td style="border:1px solid #9ca3af;background-color:${bg};padding:4pt 6pt;font-family:Arial,sans-serif;font-size:9.5pt;color:#000000;">${escapeHtml(String(row[k] ?? "—"))}</td>`
        )
        .join("");
      return `<tr>${tds}</tr>`;
    })
    .join("");

  return `
    <p style="margin:8pt 0 4pt 0;font-family:Arial,sans-serif;font-size:10.5pt;font-weight:bold;color:#000000;">${escapeHtml(heading)}</p>
    <table style="width:100%;border-collapse:collapse;margin:0 0 8pt 0;">
      <thead><tr>${thCells}</tr></thead>
      <tbody>${bodyRows}</tbody>
    </table>
  `;
}

function renderMetaRowsHtml(rows: Array<[string, string | null | undefined]>): string {
  return rows
    .filter(([, value]) => Boolean(value && value.trim()))
    .map(
      ([label, value]) =>
        `<p style="margin:0 0 2pt 0;font-family:Arial,sans-serif;font-size:10pt;color:#000000;"><strong>${escapeHtml(label)}:</strong> ${escapeHtml(String(value).trim())}</p>`
    )
    .join("");
}

function renderSubHeadingHtml(title: string): string {
  return `<p style="margin:10pt 0 4pt 0;font-family:Arial,sans-serif;font-size:11pt;font-weight:bold;text-decoration:underline;color:#000000;">${escapeHtml(title)}</p>`;
}

export async function fetchImageAsDataUrl(url: string | null): Promise<string | null> {
  if (!url) return null;
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const blob = await res.blob();
    const file = new File([blob], "signature.png", { type: blob.type || "image/png" });
    return await fileToDataUrl(file);
  } catch {
    return url;
  }
}

export function buildGoogleDocsReportPayload({
  report,
  patient,
  testResults,
  profile,
  includeSignatureData,
  signatureImageUrl,
  getTemplateByCode,
}: {
  report: Report;
  patient: Patient;
  testResults: ReportTestResult[];
  profile: ProfessionalProfile | null;
  includeSignatureData: boolean;
  signatureImageUrl: string | null;
  getTemplateByCode: (code: string) => TestTemplate | undefined;
}): { html: string; plainText: string } {
  const perception = report.clinical_perception;
  const isEvolutive = perception.report_type === "evolutive";
  const defaultTitle = isEvolutive ? "INFORME EVOLUTIVO" : "INFORME PSICOPEDAGÓGICO";
  const effectiveDocTitle = report.report_title.trim() || defaultTitle;

  const htmlParts: string[] = [];
  const textParts: string[] = [];

  const customHeader = sanitizePastedHeaderHtml(perception.custom_header_html ?? "");
  if (customHeader) {
    htmlParts.push(`<div style="margin:0 0 12pt 0;font-family:Arial,sans-serif;color:#000000;">${customHeader}</div>`);
  } else {
    const clinicLines = [perception.clinic_name?.trim(), perception.clinic_address?.trim()].filter(
      (line): line is string => Boolean(line)
    );
    const fallbackProfileLines =
      clinicLines.length > 0
        ? clinicLines
        : [
            profile?.clinic_header?.trim(),
            profile?.title?.trim(),
            profile?.full_name?.trim(),
            profile?.contact_email?.trim(),
            profile?.phone?.trim() ? `Tel: ${profile.phone.trim()}` : "",
          ].filter((line): line is string => Boolean(line));

    if (fallbackProfileLines.length > 0) {
      htmlParts.push(
        `<p style="margin:0 0 12pt 0;text-align:right;font-family:Arial,sans-serif;font-size:9.5pt;color:#000000;">${fallbackProfileLines.map(escapeHtml).join("<br/>")}</p>`
      );
      textParts.push(fallbackProfileLines.join("\n"));
    }
  }

  htmlParts.push(
    `<p style="margin:0 0 14pt 0;text-align:center;font-family:Arial,sans-serif;font-size:13pt;font-weight:bold;text-decoration:underline;color:#000000;">${escapeHtml(effectiveDocTitle)}</p>`
  );
  textParts.push(effectiveDocTitle);

  const effectiveEducation = report.education_snapshot || patient.education_level;
  const patientDni = perception.patient_dni?.trim() ?? "";

  if (isEvolutive) {
    const dxParts = [
      perception.diagnostic_impression?.trim(),
      perception.diagnostic_codes?.length ? perception.diagnostic_codes.join(", ") : "",
    ].filter((part): part is string => Boolean(part));
    const dxValue = dxParts.join(" — ");
    const dxLabel = perception.diagnosis_mode === "presumptive" ? "Dx presuntivo" : "Dx";

    htmlParts.push(renderSubHeadingHtml("I.- DATOS IDENTIFICATORIOS DEL PACIENTE"));
    htmlParts.push(
      renderMetaRowsHtml([
        ["Nombre y apellido", patient.full_name],
        ["Fecha de nacimiento", patient.birth_date],
        ["Edad", report.age_at_evaluation],
        ["DNI", patientDni],
        ["Escolaridad", effectiveEducation],
        ["Institución", patient.school_name],
        [dxLabel, dxValue],
        ["Período evaluado", perception.evaluation_period],
        ["Fecha de emisión", report.evaluation_date],
      ])
    );

    const profRows: Array<[string, string | undefined]> = [
      ["Profesional", profile?.full_name],
      ["Título", profile?.title],
      ["Matrícula", profile?.license_info],
    ];
    if (profRows.some(([, val]) => val?.trim())) {
      htmlParts.push(renderSubHeadingHtml("II.- DATOS DE LA PROFESIONAL TRATANTE"));
      htmlParts.push(renderMetaRowsHtml(profRows));
    }
  } else {
    const profLine = `${profile?.full_name ?? ""} ${profile?.license_info ? `(${profile.license_info})` : ""}`.trim();
    htmlParts.push(
      renderMetaRowsHtml([
        ["NOMBRE Y APELLIDO", patient.full_name],
        ["DNI", patientDni],
        ["FECHA DE NACIMIENTO", patient.birth_date],
        ["EDAD CRONOLÓGICA", report.age_at_evaluation],
        ["ESCOLARIDAD / OCUPACIÓN", effectiveEducation],
        ["INSTITUCIÓN", patient.school_name],
        ["PROFESIONAL INTERVINIENTE", profLine],
        ["FECHA DE EVALUACIÓN", report.evaluation_date],
      ])
    );

    if (testResults.length > 0) {
      htmlParts.push(renderSubHeadingHtml("PRUEBAS ADMINISTRADAS"));
      const items = testResults
        .map((tr) => {
          const tpl = getTemplateByCode(tr.template_code);
          const name = tpl?.name || tr.template_code;
          const label = tr.variant ? `${name} (${tr.variant})` : name;
          return `<li style="margin:0 0 2pt 0;font-family:Arial,sans-serif;font-size:10pt;color:#000000;">${escapeHtml(label)}</li>`;
        })
        .join("");
      htmlParts.push(`<ul style="margin:0 0 8pt 18pt;padding:0;">${items}</ul>`);
    }
  }

  const testsByCode = new Map<string, ReportTestResult[]>();
  for (const tr of testResults) {
    const group = testsByCode.get(tr.template_code) ?? [];
    group.push(tr);
    testsByCode.set(tr.template_code, group);
  }

  const renderedCodes = new Set<string>();
  const seenTitles = new Set<string>([normalizeHeading(effectiveDocTitle)]);

  for (const sec of report.generated_sections ?? []) {
    const secTitle = (sec.title ?? "").trim();
    const secContent = (sec.content ?? "").trim();
    const linkedCode = sec.linked_test_code;

    const normTitle = normalizeHeading(secTitle);
    if (secTitle && !seenTitles.has(normTitle)) {
      seenTitles.add(normTitle);
      htmlParts.push(renderSubHeadingHtml(secTitle.toUpperCase()));
      textParts.push(secTitle.toUpperCase());
    }

    if (linkedCode && testsByCode.has(linkedCode) && !renderedCodes.has(linkedCode)) {
      renderedCodes.add(linkedCode);
      const tpl = getTemplateByCode(linkedCode);
      const tplName = tpl?.short_name || linkedCode;
      for (const tr of testsByCode.get(linkedCode) ?? []) {
        const tableHtml = renderTestTableHtml(tr, tplName);
        if (tableHtml) htmlParts.push(tableHtml);
      }
    }

    if (secContent) {
      htmlParts.push(renderSectionContentHtml(secContent, [secTitle, effectiveDocTitle]));
      textParts.push(stripDuplicateLeadingTitle(secContent, [secTitle, effectiveDocTitle]));
    }
  }

  const signatureLines = includeSignatureData
    ? [profile?.full_name, profile?.title, profile?.license_info].filter(
        (line): line is string => Boolean(line && line.trim())
      )
    : [];

  if (signatureImageUrl || signatureLines.length > 0) {
    const sigHtmlItems: string[] = [];
    if (signatureImageUrl) {
      sigHtmlItems.push(
        `<img src="${escapeHtml(signatureImageUrl)}" alt="Firma digital" width="150" style="max-width:150px;height:auto;display:inline-block;"/><br/>`
      );
    }
    if (signatureLines.length > 0) {
      sigHtmlItems.push(signatureLines.map((line) => escapeHtml(line.trim())).join("<br/>"));
      textParts.push(signatureLines.map((line) => line.trim()).join("\n"));
    }
    htmlParts.push(
      `<p style="margin:24pt 0 0 0;text-align:right;font-family:Arial,sans-serif;font-size:9.5pt;color:#000000;">${sigHtmlItems.join("")}</p>`
    );
  }

  const html = `<div style="font-family:Arial,sans-serif;color:#000000;">${htmlParts.join("")}</div>`;
  const plainText = textParts.filter(Boolean).join("\n\n");
  return { html, plainText };
}

export async function copyHtmlReportToClipboard(payload: {
  html: string;
  plainText: string;
}): Promise<void> {
  if (typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
    const htmlBlob = new Blob([payload.html], { type: "text/html" });
    const textBlob = new Blob([payload.plainText], { type: "text/plain" });
    await navigator.clipboard.write([
      new ClipboardItem({
        "text/html": htmlBlob,
        "text/plain": textBlob,
      }),
    ]);
    return;
  }

  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(payload.plainText);
    return;
  }

  throw new Error("Tu navegador no permite copiar al portapapeles automáticamente.");
}
