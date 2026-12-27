import { parseActionsFromUnknown } from "@/lib/actions/schema";
import type { CanvasSnapshot, CommandResponse } from "@/lib/actions/types";
import { buildCommandPrompt } from "./prompts";

const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";

interface GeminiPart {
  text?: string;
}

interface GeminiCandidate {
  content?: {
    parts?: GeminiPart[];
  };
}

interface GeminiApiResponse {
  candidates?: GeminiCandidate[];
  error?: {
    message?: string;
  };
}

export class LlmProviderError extends Error {
  readonly status: number;

  constructor(message: string, status = 500) {
    super(message);
    this.name = "LlmProviderError";
    this.status = status;
  }
}

function extractTextFromGemini(payload: GeminiApiResponse): string {
  const parts = payload.candidates?.[0]?.content?.parts;
  const text = parts
    ?.map((part) => part.text ?? "")
    .join("")
    .trim();

  if (!text) {
    throw new LlmProviderError(
      "The model returned an empty response. Try again.",
      502,
    );
  }

  return text;
}

function safeParseJson(text: string): unknown {
  const trimmed = text
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();

  return JSON.parse(trimmed);
}

async function callGemini(prompt: string): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new LlmProviderError(
      "GEMINI_API_KEY is not configured on the server.",
      503,
    );
  }

  const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      contents: [
        {
          role: "user",
          parts: [{ text: prompt }],
        },
      ],
      generationConfig: {
        temperature: 0.1,
        responseMimeType: "application/json",
      },
    }),
  });

  if (response.status === 429) {
    throw new LlmProviderError(
      "Rate limit reached. Wait a moment and try again.",
      429,
    );
  }

  if (response.status === 401 || response.status === 403) {
    throw new LlmProviderError(
      "Gemini API key was rejected. Check GEMINI_API_KEY in .env.local.",
      response.status,
    );
  }

  if (response.status === 404) {
    throw new LlmProviderError(
      `Gemini model "${model}" was not found. Check GEMINI_MODEL in .env.local.`,
      404,
    );
  }

  if (!response.ok) {
    throw new LlmProviderError(
      "Could not reach the AI service. Try again.",
      502,
    );
  }

  const payload = (await response.json()) as GeminiApiResponse;
  return extractTextFromGemini(payload);
}

export interface GenerateActionsOptions {
  command: string;
  snapshot: CanvasSnapshot;
  callModel?: (prompt: string) => Promise<string>;
}

export async function generateActions({
  command,
  snapshot,
  callModel = callGemini,
}: GenerateActionsOptions): Promise<CommandResponse> {
  const provider = (process.env.LLM_PROVIDER?.trim() || "gemini").toLowerCase();
  if (callModel === callGemini && provider !== "gemini") {
    throw new LlmProviderError(`Unsupported LLM provider: ${provider}.`, 500);
  }

  let validationError: string | undefined;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    const prompt = buildCommandPrompt(command, snapshot, validationError);
    const rawText = await callModel(prompt);

    let decoded: unknown;
    try {
      decoded = safeParseJson(rawText);
    } catch {
      validationError = "Response was not valid JSON.";
      continue;
    }

    const parsed = parseActionsFromUnknown(decoded);
    if (parsed.actions.length > 0) {
      return {
        actions: parsed.actions,
        droppedCount: parsed.droppedCount,
      };
    }

    validationError =
      parsed.errors[0] ?? "Response did not include any valid actions.";
  }

  throw new LlmProviderError("Could not understand that. Try rephrasing.", 422);
}
