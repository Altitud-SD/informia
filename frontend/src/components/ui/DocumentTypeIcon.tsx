export type StyleDocumentKind = "pdf" | "word" | "document";

export function DocumentTypeIcon({
  kind,
  className = "h-9 w-9",
}: {
  kind: StyleDocumentKind;
  className?: string;
}) {
  if (kind === "pdf") {
    return (
      <svg
        viewBox="0 0 40 44"
        aria-label="Archivo PDF"
        className={`shrink-0 ${className}`}
      >
        <path
          d="M6 2h20l10 10v28a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z"
          style={{ fill: "var(--color-pdf-bg)", stroke: "var(--color-pdf-border)" }}
          strokeWidth="2"
        />
        <path
          d="M26 2v8a2 2 0 0 0 2 2h8"
          fill="none"
          style={{ stroke: "var(--color-pdf-border)" }}
          strokeWidth="2"
        />
        <rect
          x="7"
          y="21"
          width="26"
          height="13"
          rx="2.5"
          style={{ fill: "var(--color-pdf-ink)" }}
        />
        <text
          x="20"
          y="30.5"
          textAnchor="middle"
          fontSize="9"
          fontWeight="800"
          letterSpacing="0.5"
          style={{ fill: "var(--color-ink-inverse)" }}
        >
          PDF
        </text>
      </svg>
    );
  }

  if (kind === "word") {
    return (
      <svg
        viewBox="0 0 40 44"
        aria-label="Archivo Word"
        className={`shrink-0 ${className}`}
      >
        <path
          d="M6 2h20l10 10v28a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z"
          style={{ fill: "var(--color-word-bg)", stroke: "var(--color-word-border)" }}
          strokeWidth="2"
        />
        <path
          d="M26 2v8a2 2 0 0 0 2 2h8"
          fill="none"
          style={{ stroke: "var(--color-word-border)" }}
          strokeWidth="2"
        />
        <rect
          x="7"
          y="21"
          width="26"
          height="13"
          rx="2.5"
          style={{ fill: "var(--color-word-ink)" }}
        />
        <text
          x="20"
          y="30.5"
          textAnchor="middle"
          fontSize="8.5"
          fontWeight="800"
          letterSpacing="0.4"
          style={{ fill: "var(--color-ink-inverse)" }}
        >
          DOC
        </text>
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 40 44"
      aria-label="Documento guardado"
      className={`shrink-0 ${className}`}
    >
      <path
        d="M6 2h20l10 10v28a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z"
        style={{ fill: "var(--color-brand-soft-bg)", stroke: "var(--color-brand-soft-border)" }}
        strokeWidth="2"
      />
      <path
        d="M26 2v8a2 2 0 0 0 2 2h8"
        fill="none"
        style={{ stroke: "var(--color-brand-soft-border)" }}
        strokeWidth="2"
      />
      <line
        x1="11"
        y1="22"
        x2="29"
        y2="22"
        style={{ stroke: "var(--color-brand-primary)" }}
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <line
        x1="11"
        y1="29"
        x2="24"
        y2="29"
        style={{ stroke: "var(--color-brand-primary)" }}
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
