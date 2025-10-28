"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type SpeechRecognitionEventLike = {
  resultIndex: number;
  results: {
    [index: number]: {
      [index: number]: {
        transcript: string;
      };
    };
    length: number;
  };
};

type SpeechRecognitionLike = {
  continuous: boolean;
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onend: (() => void) | null;
};

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

export type VoiceIntent =
  | "capture"
  | "record"
  | "stop"
  | "toggle-pro"
  | "switch-overlay"
  | "none";

export type VoiceCommandHandler = {
  onCapture?: () => void;
  onStartRecording?: () => void;
  onStopRecording?: () => void;
  onTogglePro?: () => void;
  onSwitchOverlay?: () => void;
};

const normalize = (phrase: string) => phrase.toLowerCase().trim();

const resolveIntent = (phrase: string): VoiceIntent => {
  const normalized = normalize(phrase);

  if (/capture|snap|take photo|take shot/.test(normalized)) return "capture";
  if (/start record|begin recording|action|roll|shoot/.test(normalized)) return "record";
  if (/stop record|cut|freeze|halt/.test(normalized)) return "stop";
  if (/pro mode|expert mode|manual/.test(normalized)) return "toggle-pro";
  if (/overlay|grid|guide/.test(normalized)) return "switch-overlay";

  return "none";
};

export const useVoiceAssistant = (
  enabled: boolean,
  handlers: VoiceCommandHandler
) => {
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [lastCommand, setLastCommand] = useState<VoiceIntent>("none");

  const start = useCallback(() => {
    if (!enabled) return;
    if (typeof window === "undefined") return;
    const SpeechRecognitionClass: SpeechRecognitionConstructor | undefined =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognitionClass) return;

    if (!recognitionRef.current) {
      recognitionRef.current = new SpeechRecognitionClass();
      recognitionRef.current.continuous = true;
      recognitionRef.current.lang = "en-US";
      recognitionRef.current.interimResults = false;
      recognitionRef.current.maxAlternatives = 1;

      recognitionRef.current.onresult = (event: SpeechRecognitionEventLike) => {
        const transcript = event.results[event.resultIndex][0].transcript;
        const intent = resolveIntent(transcript);
        setLastCommand(intent);

        switch (intent) {
          case "capture":
            handlers.onCapture?.();
            break;
          case "record":
            handlers.onStartRecording?.();
            break;
          case "stop":
            handlers.onStopRecording?.();
            break;
          case "toggle-pro":
            handlers.onTogglePro?.();
            break;
          case "switch-overlay":
            handlers.onSwitchOverlay?.();
            break;
          default:
            break;
        }
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
        if (enabled) {
          window.setTimeout(() => {
            start();
          }, 800);
        }
      };
    }

    if (!isListening) {
      try {
        recognitionRef.current.start();
        setIsListening(true);
      } catch (error) {
        console.warn("Voice assistant start error", error);
      }
    }
  }, [enabled, handlers, isListening]);

  const stop = useCallback(() => {
    recognitionRef.current?.stop();
    setIsListening(false);
  }, []);

  useEffect(() => {
    if (enabled) {
      start();
    } else {
      stop();
    }

    return () => {
      stop();
    };
  }, [enabled, start, stop]);

  return {
    isListening,
    lastCommand
  };
};
