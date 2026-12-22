import type { SpeechCallbacks, SpeechProvider } from "./types";

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  readonly isFinal: boolean;
  readonly length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionResultListLike {
  readonly length: number;
  [index: number]: SpeechRecognitionResultLike;
}

interface SpeechRecognitionEventLike {
  readonly resultIndex: number;
  readonly results: SpeechRecognitionResultListLike;
}

interface SpeechRecognitionErrorEventLike {
  readonly error: string;
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

interface WindowWithSpeechRecognition extends Window {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
}

export function mapSpeechError(errorCode: string): string {
  switch (errorCode) {
    case "not-allowed":
    case "service-not-allowed":
      return "Microphone access is blocked. Type your command instead.";
    case "audio-capture":
      return "No microphone found. Type your command instead.";
    case "no-speech":
      return "No speech detected. Try again.";
    case "network":
      return "Speech service is unavailable. Type your command instead.";
    default:
      return "Could not capture speech. Type your command instead.";
  }
}

function getSpeechRecognitionConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === "undefined") {
    return null;
  }

  const win = window as WindowWithSpeechRecognition;
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export function buildTranscript(results: SpeechRecognitionResultListLike): {
  transcript: string;
  hasFinal: boolean;
} {
  let finalText = "";
  let interimText = "";
  let hasFinal = false;

  for (let i = 0; i < results.length; i += 1) {
    const result = results[i];
    const alternative = result?.[0];
    if (!alternative) {
      continue;
    }

    if (result.isFinal) {
      finalText += alternative.transcript;
      hasFinal = true;
    } else {
      interimText += alternative.transcript;
    }
  }

  const combined = `${finalText} ${interimText}`.replace(/\s+/g, " ").trim();
  return { transcript: combined, hasFinal };
}

export class BrowserSpeechProvider implements SpeechProvider {
  private recognition: SpeechRecognitionLike | null = null;

  isSupported(): boolean {
    return getSpeechRecognitionConstructor() !== null;
  }

  start(callbacks: SpeechCallbacks): void {
    const SpeechRecognitionCtor = getSpeechRecognitionConstructor();
    if (!SpeechRecognitionCtor) {
      callbacks.onError?.(
        "Speech recognition is not supported in this browser. Type your command instead.",
      );
      return;
    }

    this.abort();

    const recognition = new SpeechRecognitionCtor();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    recognition.onstart = () => {
      callbacks.onStart?.();
    };

    recognition.onresult = (event) => {
      const { transcript, hasFinal } = buildTranscript(event.results);
      callbacks.onTranscript?.({
        transcript,
        isFinal: hasFinal,
      });
    };

    recognition.onerror = (event) => {
      if (event.error === "aborted") {
        return;
      }
      callbacks.onError?.(mapSpeechError(event.error));
    };

    recognition.onend = () => {
      if (this.recognition === recognition) {
        this.recognition = null;
      }
      callbacks.onEnd?.();
    };

    this.recognition = recognition;

    try {
      recognition.start();
    } catch {
      this.recognition = null;
      callbacks.onError?.(
        "Could not start the microphone. Type your command instead.",
      );
    }
  }

  stop(): void {
    if (!this.recognition) {
      return;
    }
    try {
      this.recognition.stop();
    } catch {
      this.recognition = null;
    }
  }

  abort(): void {
    if (!this.recognition) {
      return;
    }
    const active = this.recognition;
    this.recognition = null;
    try {
      active.abort();
    } catch {
      // Ignore abort errors when recognition has already ended.
    }
  }
}

export function createBrowserSpeechProvider(): SpeechProvider {
  return new BrowserSpeechProvider();
}
