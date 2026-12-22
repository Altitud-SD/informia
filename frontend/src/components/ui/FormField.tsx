"use client";

import { useId } from "react";
import { useVoiceDictation } from "@/hooks/useVoiceDictation";
import { VoiceDictationButton, VoiceDictationStatus } from "./VoiceDictationButton";

const TEXTAREA_BASE =
  "w-full rounded-lg border border-line bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted transition focus:border-brand-600 focus-visible:ring-2 focus-visible:ring-focus-ring";

const FLOATING_INPUT_BASE =
  "peer h-13 w-full rounded-lg border border-line bg-surface px-3.5 pt-5 pb-1.5 text-sm text-ink placeholder:text-transparent transition focus:border-brand-600 focus-visible:ring-2 focus-visible:ring-focus-ring";

const FLOATING_LABEL_BASE =
  "pointer-events-none absolute top-2 left-3.5 origin-left text-[11px] font-semibold text-ink-muted transition-all duration-150 peer-placeholder-shown:top-1/2 peer-placeholder-shown:-translate-y-1/2 peer-placeholder-shown:text-sm peer-placeholder-shown:font-normal peer-focus:top-2 peer-focus:translate-y-0 peer-focus:text-[11px] peer-focus:font-semibold peer-focus:text-brand-primary";

const STATIC_TOP_INPUT_BASE =
  "peer h-13 w-full rounded-lg border border-line bg-surface px-3.5 pt-5 pb-1.5 text-sm text-ink transition focus:border-brand-600 focus-visible:ring-2 focus-visible:ring-focus-ring";

const STATIC_TOP_LABEL_BASE =
  "pointer-events-none absolute top-2 left-3.5 text-[11px] font-semibold text-ink-muted peer-focus:text-brand-primary";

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
  type = "text",
  placeholder,
  className = "",
  onVoiceChange,
  value,
  ...inputProps
}: React.InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  hint?: string;
  onVoiceChange?: (nextValue: string) => void;
}) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const hintId = hint ? `${fieldId}-hint` : undefined;
  const isFixedTopType = type === "date" || type === "time" || type === "datetime-local";
  const voiceEnabled = Boolean(onVoiceChange) && !isFixedTopType;
  const voice = useVoiceDictation({
    value: String(value ?? ""),
    onChangeText: onVoiceChange,
  });

  return (
    <div className={className}>
      <div className="relative">
        <input
          id={fieldId}
          type={type}
          required={required}
          value={value}
          placeholder={isFixedTopType ? placeholder : placeholder || " "}
          aria-describedby={hintId}
          className={`${isFixedTopType ? STATIC_TOP_INPUT_BASE : FLOATING_INPUT_BASE} ${
            voiceEnabled ? "pr-11" : ""
          }`}
          {...inputProps}
        />
        <label
          htmlFor={fieldId}
          className={`${isFixedTopType ? STATIC_TOP_LABEL_BASE : FLOATING_LABEL_BASE} ${
            voiceEnabled ? "max-w-[calc(100%-3rem)] truncate" : ""
          }`}
        >
          {label}
          {required && (
            <span className="ml-0.5 text-danger-ink" aria-hidden="true">
              *
            </span>
          )}
        </label>
        {voiceEnabled && (
          <div className="absolute top-1/2 right-2 -translate-y-1/2">
            <VoiceDictationButton
              fieldLabel={label}
              isListening={voice.isListening}
              isSupported={voice.isSupported}
              onClick={voice.toggleListening}
              size="sm"
            />
          </div>
        )}
      </div>
      {voiceEnabled && (
        <VoiceDictationStatus
          isListening={voice.isListening}
          interimText={voice.interimText}
          errorMessage={voice.errorMessage}
        />
      )}
      {hint && (
        <p id={hintId} className="mt-1 text-xs text-ink-muted">
          {hint}
        </p>
      )}
    </div>
  );
}

export function TextAreaField({
  label,
  hint,
  required,
  id,
  className = "",
  textareaClassName = "",
  onVoiceChange,
  value,
  ...textareaProps
}: React.TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label: string;
  hint?: string;
  textareaClassName?: string;
  onVoiceChange?: (nextValue: string) => void;
}) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const hintId = hint ? `${fieldId}-hint` : undefined;
  const voiceEnabled = Boolean(onVoiceChange);
  const voice = useVoiceDictation({
    value: String(value ?? ""),
    onChangeText: onVoiceChange,
  });

  return (
    <FormField
      label={label}
      htmlFor={fieldId}
      hint={hint}
      hintId={hintId}
      required={required}
      className={className}
    >
      <div className="relative mt-1">
        <textarea
          id={fieldId}
          required={required}
          value={value}
          aria-describedby={hintId}
          className={`${TEXTAREA_BASE} leading-relaxed ${
            voiceEnabled ? "pr-11" : ""
          } ${textareaClassName}`}
          {...textareaProps}
        />
        {voiceEnabled && (
          <div className="absolute top-2 right-2">
            <VoiceDictationButton
              fieldLabel={label}
              isListening={voice.isListening}
              isSupported={voice.isSupported}
              onClick={voice.toggleListening}
              size="sm"
            />
          </div>
        )}
      </div>
      {voiceEnabled && (
        <VoiceDictationStatus
          isListening={voice.isListening}
          interimText={voice.interimText}
          errorMessage={voice.errorMessage}
        />
      )}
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
    <div className={className}>
      <div className="relative">
        <select
          id={fieldId}
          required={required}
          aria-describedby={hintId}
          className={STATIC_TOP_INPUT_BASE}
          {...selectProps}
        >
          {children}
        </select>
        <label htmlFor={fieldId} className={STATIC_TOP_LABEL_BASE}>
          {label}
          {required && (
            <span className="ml-0.5 text-danger-ink" aria-hidden="true">
              *
            </span>
          )}
        </label>
      </div>
      {hint && (
        <p id={hintId} className="mt-1 text-xs text-ink-muted">
          {hint}
        </p>
      )}
    </div>
  );
}
