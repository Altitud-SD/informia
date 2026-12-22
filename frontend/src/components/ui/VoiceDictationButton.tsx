"use client";

import { Mic, Square } from "lucide-react";
import { useVoiceDictation } from "@/hooks/useVoiceDictation";

export function VoiceDictationButton({
  fieldLabel,
  isListening,
  isSupported,
  onClick,
  size = "md",
  className = "",
}: {
  fieldLabel: string;
  isListening: boolean;
  isSupported: boolean;
  onClick: () => void;
  size?: "sm" | "md";
  className?: string;
}) {
  const dimensionClass = size === "sm" ? "h-7 w-7" : "h-8 w-8";
  const iconClass = size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4";

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={isListening}
      aria-label={
        isListening
          ? `Detener dictado por voz en ${fieldLabel}`
          : `Dictar por voz en ${fieldLabel}`
      }
      title={
        !isSupported
          ? "Dictado por voz disponible en Chrome o Edge"
          : isListening
            ? "Escuchando... Hacé clic para detener"
            : "Dictar por voz"
      }
      className={`inline-flex shrink-0 items-center justify-center rounded-lg transition focus-visible:ring-2 focus-visible:ring-focus-ring ${dimensionClass} ${
        isListening
          ? "animate-pulse border border-danger-border bg-danger-bg text-danger-ink shadow-sm"
          : "text-ink-muted hover:bg-brand-soft-bg hover:text-brand-primary"
      } ${className}`}
    >
      {isListening ? (
        <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
      ) : (
        <Mic className={iconClass} aria-hidden="true" />
      )}
    </button>
  );
}

export function VoiceDictationStatus({
  isListening,
  interimText,
  errorMessage,
}: {
  isListening: boolean;
  interimText: string;
  errorMessage: string | null;
}) {
  if (!isListening && !errorMessage) {
    return null;
  }

  if (errorMessage) {
    return (
      <p role="status" className="mt-1 text-xs font-medium text-danger-ink">
        {errorMessage}
      </p>
    );
  }

  return (
    <p aria-live="polite" className="mt-1 text-xs font-medium text-brand-primary">
      {interimText ? `Escuchando: "${interimText}"` : "Escuchando... hablá para dictar."}
    </p>
  );
}

export function VoiceInlineInput({
  fieldLabel,
  value,
  onChangeText,
  className = "",
  ...inputProps
}: React.InputHTMLAttributes<HTMLInputElement> & {
  fieldLabel: string;
  value: string;
  onChangeText: (nextValue: string) => void;
}) {
  const voice = useVoiceDictation({ value, onChangeText });

  return (
    <div className="w-full">
      <div className="relative">
        <input
          value={value}
          aria-label={fieldLabel}
          className={`pr-9 ${className}`}
          {...inputProps}
        />
        <div className="absolute top-1/2 right-1.5 -translate-y-1/2">
          <VoiceDictationButton
            fieldLabel={fieldLabel}
            isListening={voice.isListening}
            isSupported={voice.isSupported}
            onClick={voice.toggleListening}
            size="sm"
          />
        </div>
      </div>
      <VoiceDictationStatus
        isListening={voice.isListening}
        interimText={voice.interimText}
        errorMessage={voice.errorMessage}
      />
    </div>
  );
}

export function VoicePlainTextArea({
  fieldLabel,
  value,
  onChangeText,
  className = "",
  ...textareaProps
}: React.TextareaHTMLAttributes<HTMLTextAreaElement> & {
  fieldLabel: string;
  value: string;
  onChangeText: (nextValue: string) => void;
}) {
  const voice = useVoiceDictation({ value, onChangeText });

  return (
    <div>
      <div className="relative">
        <textarea
          value={value}
          aria-label={fieldLabel}
          className={`pr-11 ${className}`}
          {...textareaProps}
        />
        <div className="absolute top-2 right-2">
          <VoiceDictationButton
            fieldLabel={fieldLabel}
            isListening={voice.isListening}
            isSupported={voice.isSupported}
            onClick={voice.toggleListening}
            size="sm"
          />
        </div>
      </div>
      <VoiceDictationStatus
        isListening={voice.isListening}
        interimText={voice.interimText}
        errorMessage={voice.errorMessage}
      />
    </div>
  );
}
