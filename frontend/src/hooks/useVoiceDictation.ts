"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

type SpeechWindow = Window & {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
};

let stopActiveRecognition: (() => void) | null = null;

function getSpeechRecognitionConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === "undefined") {
    return null;
  }
  const win = window as SpeechWindow;
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

function capitalizeSentenceStart(text: string, locale: string): string {
  return text.replace(/^([\s"¿¡(\[]*)([\p{L}])/u, (_match, prefix: string, firstChar: string) => {
    return `${prefix}${firstChar.toLocaleUpperCase(locale)}`;
  });
}

function appendTranscript(
  current: string,
  addition: string,
  forceCapitalize: boolean,
  locale: string
): string {
  const cleanedAddition = addition.trim();
  if (!cleanedAddition) {
    return current;
  }
  const shouldCapitalize =
    forceCapitalize || !current.trim() || /[.!?…\n]\s*$/.test(current);
  const formattedAddition = shouldCapitalize
    ? capitalizeSentenceStart(cleanedAddition, locale)
    : cleanedAddition;

  if (!current.trim()) {
    return formattedAddition;
  }
  const separator = /[\s\n]$/.test(current) ? "" : " ";
  return `${current}${separator}${formattedAddition}`;
}

function mapSpeechError(code: string): string {
  switch (code) {
    case "not-allowed":
    case "service-not-allowed":
      return "Permiso de micrófono denegado. Habilitalo en el navegador.";
    case "no-speech":
      return "No se detectó voz. Intentá hablar más cerca del micrófono.";
    case "audio-capture":
      return "No se encontró ningún micrófono disponible.";
    case "network":
      return "No se pudo transcribir por un problema de red.";
    default:
      return "No se pudo completar el dictado por voz.";
  }
}

export function useVoiceDictation({
  value,
  onChangeText,
  lang = "es-AR",
}: {
  value: string;
  onChangeText?: (nextValue: string) => void;
  lang?: string;
}) {
  const [isSupported, setIsSupported] = useState(true);
  const [isListening, setIsListening] = useState(false);
  const [interimText, setInterimText] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const valueRef = useRef(value);
  const onChangeTextRef = useRef(onChangeText);
  const capitalizeNextChunkRef = useRef(false);

  useEffect(() => {
    valueRef.current = value;
  }, [value]);

  useEffect(() => {
    onChangeTextRef.current = onChangeText;
  }, [onChangeText]);

  useEffect(() => {
    setIsSupported(getSpeechRecognitionConstructor() !== null);
  }, []);

  const stop = useCallback(() => {
    const instance = recognitionRef.current;
    recognitionRef.current = null;
    if (instance) {
      try {
        instance.stop();
      } catch {
        setIsListening(false);
      }
    }
    setIsListening(false);
    setInterimText("");
  }, []);

  useEffect(() => {
    return () => {
      if (stopActiveRecognition === stop) {
        stopActiveRecognition = null;
      }
      const instance = recognitionRef.current;
      recognitionRef.current = null;
      if (instance) {
        try {
          instance.stop();
        } catch {
          return;
        }
      }
    };
  }, [stop]);

  const toggleListening = useCallback(() => {
    if (!onChangeTextRef.current) {
      return;
    }

    if (isListening) {
      if (stopActiveRecognition === stop) {
        stopActiveRecognition = null;
      }
      stop();
      return;
    }

    const RecognitionCtor = getSpeechRecognitionConstructor();
    if (!RecognitionCtor) {
      setIsSupported(false);
      setErrorMessage("El dictado por voz funciona en Chrome o Edge.");
      return;
    }

    if (stopActiveRecognition && stopActiveRecognition !== stop) {
      stopActiveRecognition();
    }

    setErrorMessage(null);
    setInterimText("");
    capitalizeNextChunkRef.current = true;

    const recognition = new RecognitionCtor();
    recognition.lang = lang;
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onresult = (event) => {
      let finalChunk = "";
      let interimChunk = "";

      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        const transcript = result[0]?.transcript ?? "";
        if (result.isFinal) {
          finalChunk += ` ${transcript}`;
        } else {
          interimChunk += transcript;
        }
      }

      setInterimText(interimChunk.trim());

      if (finalChunk.trim() && onChangeTextRef.current) {
        const nextValue = appendTranscript(
          valueRef.current,
          finalChunk,
          capitalizeNextChunkRef.current,
          lang
        );
        capitalizeNextChunkRef.current = false;
        valueRef.current = nextValue;
        onChangeTextRef.current(nextValue);
      }
    };

    recognition.onerror = (event) => {
      if (event.error === "aborted") {
        return;
      }
      setErrorMessage(mapSpeechError(event.error));
      setIsListening(false);
      setInterimText("");
    };

    recognition.onend = () => {
      if (recognitionRef.current === recognition) {
        recognitionRef.current = null;
      }
      if (stopActiveRecognition === stop) {
        stopActiveRecognition = null;
      }
      setIsListening(false);
      setInterimText("");
    };

    try {
      recognitionRef.current = recognition;
      stopActiveRecognition = stop;
      recognition.start();
      setIsListening(true);
    } catch {
      recognitionRef.current = null;
      stopActiveRecognition = null;
      setIsListening(false);
      setErrorMessage("No se pudo iniciar el micrófono.");
    }
  }, [isListening, lang, stop]);

  return {
    isSupported,
    isListening,
    interimText,
    errorMessage,
    toggleListening,
  };
}
