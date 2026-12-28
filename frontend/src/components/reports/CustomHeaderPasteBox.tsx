"use client";

import { useEffect, useId, useRef } from "react";
import { ClipboardPaste, Trash2 } from "lucide-react";
import { CardSection } from "@/components/ui/Card";
import { useReportWorkspace } from "@/hooks/useReportWorkspace";
import {
  fileToDataUrl,
  sanitizePastedHeaderHtml,
  tryInlineImageUrls,
} from "@/utils/htmlSanitizer";

export function CustomHeaderPasteBox() {
  const { report, updatePerception } = useReportWorkspace();
  const editorRef = useRef<HTMLDivElement>(null);
  const labelId = useId();
  const savedHtml = report.clinical_perception.custom_header_html ?? "";
  const isEmpty = !savedHtml.trim();

  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    if (el.innerHTML !== savedHtml) {
      el.innerHTML = savedHtml;
    }
  }, [savedHtml]);

  function syncFromDom() {
    const el = editorRef.current;
    if (!el) return;
    const cleaned = sanitizePastedHeaderHtml(el.innerHTML);
    updatePerception("custom_header_html", cleaned);
  }

  async function handlePaste(e: React.ClipboardEvent<HTMLDivElement>) {
    const el = editorRef.current;
    if (!el) return;

    const htmlData = e.clipboardData.getData("text/html");
    const imageFile = Array.from(e.clipboardData.files).find((file) =>
      file.type.startsWith("image/")
    );

    if (htmlData) {
      e.preventDefault();
      const cleanHtml = sanitizePastedHeaderHtml(htmlData);
      if (isEmpty) {
        el.innerHTML = cleanHtml;
      } else {
        const selection = window.getSelection();
        if (selection && selection.rangeCount > 0 && el.contains(selection.anchorNode)) {
          const range = selection.getRangeAt(0);
          range.deleteContents();
          const fragment = range.createContextualFragment(cleanHtml);
          range.insertNode(fragment);
          range.collapse(false);
        } else {
          el.innerHTML = `${el.innerHTML}${cleanHtml}`;
        }
      }
      syncFromDom();
      await tryInlineImageUrls(el);
      syncFromDom();
      return;
    }

    if (imageFile) {
      e.preventDefault();
      try {
        const dataUrl = await fileToDataUrl(imageFile);
        const imgHtml = `<p><img src="${dataUrl}" alt="Imagen de encabezado" /></p>`;
        if (isEmpty) {
          el.innerHTML = imgHtml;
        } else {
          el.innerHTML = `${el.innerHTML}${imgHtml}`;
        }
        syncFromDom();
      } catch {
        // Ignorar si falla la lectura de la imagen del portapapeles.
      }
    }
  }

  function handleClear() {
    if (editorRef.current) {
      editorRef.current.innerHTML = "";
    }
    updatePerception("custom_header_html", "");
  }

  return (
    <CardSection className="no-print space-y-2.5 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ClipboardPaste className="h-4 w-4 text-brand-primary" aria-hidden="true" />
          <label id={labelId} className="text-xs font-bold text-ink">
            Pegar encabezado (opcional)
          </label>
        </div>
        {!isEmpty && (
          <button
            type="button"
            onClick={handleClear}
            className="inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-line-subtle bg-surface px-2.5 py-1 text-xs font-medium text-ink-muted transition hover:bg-danger-bg hover:text-danger-ink"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Quitar encabezado</span>
          </button>
        )}
      </div>

      <p className="text-xs text-ink-muted">
        Copiá y pegá el encabezado de tu consultorio. Si lo dejás vacío, se usa un encabezado
        estándar.
      </p>

      <div className="relative">
        {isEmpty && (
          <span className="pointer-events-none absolute top-3 left-3 text-xs text-ink-muted">
            Hacé clic acá y pegá tu encabezado...
          </span>
        )}
        <div
          ref={editorRef}
          role="textbox"
          aria-multiline="true"
          aria-labelledby={labelId}
          contentEditable
          suppressContentEditableWarning
          onPaste={(e) => void handlePaste(e)}
          onInput={syncFromDom}
          className="min-h-[92px] w-full rounded-lg border border-line bg-surface p-3 text-xs leading-relaxed text-ink transition focus:border-brand-600 focus-visible:ring-2 focus-visible:ring-focus-ring [&_img]:my-1 [&_img]:max-h-24 [&_img]:w-auto [&_table]:w-full [&_td]:align-top"
        />
      </div>
    </CardSection>
  );
}
