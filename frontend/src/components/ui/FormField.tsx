"use client";

import { useId } from "react";

const CONTROL_BASE =
  "mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted transition focus:border-brand-600 focus-visible:ring-2 focus-visible:ring-focus-ring";

export function FormField({
  label,
  htmlFor,
  hint,
  hintId,
  required,
  className = "",
  children,
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  hintId?: string;
  required?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="block text-xs font-semibold text-ink-secondary">
        {label}
        {required && (
          <span className="ml-0.5 text-danger-ink" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {children}
      {hint && (
        <p id={hintId} className="mt-1 text-xs text-ink-muted">
          {hint}
        </p>
      )}
    </div>
  );
}

export function TextField({
  label,
  hint,
  required,
  id,
  className = "",
  ...inputProps
}: React.InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  hint?: string;
}) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const hintId = hint ? `${fieldId}-hint` : undefined;

  return (
    <FormField
      label={label}
      htmlFor={fieldId}
      hint={hint}
      hintId={hintId}
      required={required}
      className={className}
    >
      <input
        id={fieldId}
        required={required}
        aria-describedby={hintId}
        className={CONTROL_BASE}
        {...inputProps}
      />
    </FormField>
  );
}

export function TextAreaField({
  label,
  hint,
  required,
  id,
  className = "",
  textareaClassName = "",
  ...textareaProps
}: React.TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label: string;
  hint?: string;
  textareaClassName?: string;
}) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const hintId = hint ? `${fieldId}-hint` : undefined;

  return (
    <FormField
      label={label}
      htmlFor={fieldId}
      hint={hint}
      hintId={hintId}
      required={required}
      className={className}
    >
      <textarea
        id={fieldId}
        required={required}
        aria-describedby={hintId}
        className={`${CONTROL_BASE} leading-relaxed ${textareaClassName}`}
        {...textareaProps}
      />
    </FormField>
  );
}

export function SelectField({
  label,
  hint,
  required,
  id,
  className = "",
  children,
  ...selectProps
}: React.SelectHTMLAttributes<HTMLSelectElement> & {
  label: string;
  hint?: string;
}) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const hintId = hint ? `${fieldId}-hint` : undefined;

  return (
    <FormField
      label={label}
      htmlFor={fieldId}
      hint={hint}
      hintId={hintId}
      required={required}
      className={className}
    >
      <select
        id={fieldId}
        required={required}
        aria-describedby={hintId}
        className={CONTROL_BASE}
        {...selectProps}
      >
        {children}
      </select>
    </FormField>
  );
}
