import { describe, expect, it } from "vitest";
import { isPushToTalkKey } from "@/components/use-push-to-talk";
import {
  BrowserSpeechProvider,
  buildTranscript,
  mapSpeechError,
} from "@/lib/speech";

describe("mapSpeechError", () => {
  it("maps blocked microphone errors to plain fallback copy", () => {
    expect(mapSpeechError("not-allowed")).toBe(
      "Microphone access is blocked. Type your command instead.",
    );
    expect(mapSpeechError("service-not-allowed")).toBe(
      "Microphone access is blocked. Type your command instead.",
    );
  });

  it("maps missing microphone, no speech, and network errors", () => {
    expect(mapSpeechError("audio-capture")).toBe(
      "No microphone found. Type your command instead.",
    );
    expect(mapSpeechError("no-speech")).toBe("No speech detected. Try again.");
    expect(mapSpeechError("network")).toBe(
      "Speech service is unavailable. Type your command instead.",
    );
    expect(mapSpeechError("unknown-error")).toBe(
      "Could not capture speech. Type your command instead.",
    );
  });
});

describe("buildTranscript", () => {
  it("combines final and interim speech results cleanly", () => {
    const results = {
      length: 2,
      0: { isFinal: true, length: 1, 0: { transcript: "Draw a client" } },
      1: {
        isFinal: false,
        length: 1,
        0: { transcript: "  and an API server" },
      },
    };

    expect(buildTranscript(results)).toEqual({
      transcript: "Draw a client and an API server",
      hasFinal: true,
    });
  });

  it("handles interim-only results", () => {
    const results = {
      length: 1,
      0: { isFinal: false, length: 1, 0: { transcript: "Add a database" } },
    };

    expect(buildTranscript(results)).toEqual({
      transcript: "Add a database",
      hasFinal: false,
    });
  });
});

describe("BrowserSpeechProvider", () => {
  it("reports unsupported when window is unavailable", () => {
    const provider = new BrowserSpeechProvider();
    expect(provider.isSupported()).toBe(false);
  });
});

describe("isPushToTalkKey", () => {
  it("matches Alt + Space only", () => {
    expect(
      isPushToTalkKey({
        altKey: true,
        code: "Space",
        key: " ",
      } as KeyboardEvent),
    ).toBe(true);
    expect(
      isPushToTalkKey({
        altKey: false,
        code: "Space",
        key: " ",
      } as KeyboardEvent),
    ).toBe(false);
    expect(
      isPushToTalkKey({
        altKey: true,
        code: "KeyK",
        key: "k",
      } as KeyboardEvent),
    ).toBe(false);
  });
});
