"use client";

import { useId } from "react";

const CONTROL_BASE =
  "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-600 focus:outline-none";

export function FormField({
  label,
  htmlFor,
  hint,
  required,
  className = "",
  children,
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  required?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="block text-xs font-medium text-slate-700">
        {label}
        {required && (
          <span className="ml-0.5 text-red-600" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {children}
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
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

  return (
    <FormField label={label} htmlFor={fieldId} hint={hint} required={required} className={className}>
      <input id={fieldId} required={required} className={CONTROL_BASE} {...inputProps} />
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

  return (
    <FormField label={label} htmlFor={fieldId} hint={hint} required={required} className={className}>
      <textarea
        id={fieldId}
        required={required}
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

  return (
    <FormField label={label} htmlFor={fieldId} hint={hint} required={required} className={className}>
      <select id={fieldId} required={required} className={CONTROL_BASE} {...selectProps}>
        {children}
      </select>
    </FormField>
  );
}
