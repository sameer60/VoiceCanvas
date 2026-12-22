"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  createBrowserSpeechProvider,
  type CommandStatus,
  type SpeechProvider,
} from "@/lib/speech";

interface UsePushToTalkOptions {
  onTranscript: (text: string) => void;
  provider?: SpeechProvider;
}

interface UsePushToTalkResult {
  status: CommandStatus;
  errorMessage: string | null;
  isListening: boolean;
  startListening: () => void;
  stopListening: () => void;
  setStatus: (status: CommandStatus) => void;
  setErrorMessage: (message: string | null) => void;
}

export function isPushToTalkKey(event: KeyboardEvent): boolean {
  return event.altKey && (event.code === "Space" || event.key === " ");
}

export function usePushToTalk({
  onTranscript,
  provider,
}: UsePushToTalkOptions): UsePushToTalkResult {
  const [status, setStatus] = useState<CommandStatus>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const providerRef = useRef<SpeechProvider | null>(provider ?? null);
  const onTranscriptRef = useRef(onTranscript);
  const keyHeldRef = useRef(false);
  const errorOccurredRef = useRef(false);

  useEffect(() => {
    onTranscriptRef.current = onTranscript;
  }, [onTranscript]);

  useEffect(() => {
    if (!providerRef.current) {
      providerRef.current = createBrowserSpeechProvider();
    }
    return () => {
      providerRef.current?.abort();
    };
  }, []);

  const startListening = useCallback(() => {
    const speech = providerRef.current;
    if (!speech) {
      return;
    }

    errorOccurredRef.current = false;
    setErrorMessage(null);
    setStatus("listening");

    speech.start({
      onStart: () => {
        setStatus("listening");
      },
      onTranscript: ({ transcript }) => {
        onTranscriptRef.current(transcript);
      },
      onError: (message) => {
        errorOccurredRef.current = true;
        setErrorMessage(message);
        setStatus("error");
      },
      onEnd: () => {
        if (errorOccurredRef.current) {
          return;
        }
        setStatus((current) =>
          current === "listening" || current === "transcribing"
            ? "idle"
            : current,
        );
      },
    });
  }, []);

  const stopListening = useCallback(() => {
    const speech = providerRef.current;
    if (!speech) {
      return;
    }

    setStatus((current) =>
      current === "listening" ? "transcribing" : current,
    );
    speech.stop();
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (!isPushToTalkKey(event)) {
        return;
      }
      event.preventDefault();
      if (event.repeat || keyHeldRef.current) {
        return;
      }
      keyHeldRef.current = true;
      startListening();
    };

    const handleKeyUp = (event: KeyboardEvent): void => {
      if (!keyHeldRef.current) {
        return;
      }
      if (event.code === "Space" || event.key === " " || event.key === "Alt") {
        keyHeldRef.current = false;
        stopListening();
      }
    };

    const handleBlur = (): void => {
      if (!keyHeldRef.current) {
        return;
      }
      keyHeldRef.current = false;
      stopListening();
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("blur", handleBlur);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("blur", handleBlur);
    };
  }, [startListening, stopListening]);

  return {
    status,
    errorMessage,
    isListening: status === "listening",
    startListening,
    stopListening,
    setStatus,
    setErrorMessage,
  };
}
