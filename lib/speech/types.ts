export type CommandStatus =
  "idle" | "listening" | "transcribing" | "thinking" | "done" | "error";

export interface SpeechTranscriptEvent {
  transcript: string;
  isFinal: boolean;
}

export interface SpeechCallbacks {
  onStart?: () => void;
  onTranscript?: (event: SpeechTranscriptEvent) => void;
  onEnd?: () => void;
  onError?: (message: string) => void;
}

export interface SpeechProvider {
  isSupported: () => boolean;
  start: (callbacks: SpeechCallbacks) => void;
  stop: () => void;
  abort: () => void;
}
