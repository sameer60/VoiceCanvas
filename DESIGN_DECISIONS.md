# Design Decisions

## Typed actions instead of raw Excalidraw elements

The LLM never generates Excalidraw element JSON directly. It returns a small, closed set of typed actions (`add_shape`, `add_arrow`, `update_element`, `move_element`, `delete_element`, `select_elements`, `insert_between`, `clarify`). Our executor turns those actions into real Excalidraw elements using Excalidraw's imperative API.

Why: raw scene JSON is fragile, verbose, and hard to test. Typed actions keep prompts small, make errors easy to isolate, and allow swapping the canvas or the model independently.

## Zod validation and single retry

Every LLM response is validated with Zod on both the server and the client. Unknown or malformed actions are dropped and counted rather than crashing the app. If a response is not valid JSON or produces zero valid actions, the server retries once with the validation error appended to the prompt.

## Swappable provider boundaries

- **LLM**: All model calls go through `generateActions()` in `lib/llm/provider.ts`, using native `fetch` against the Gemini REST API. No provider SDK is locked into the app.
- **Speech**: Speech input sits behind the `SpeechProvider` interface in `lib/speech/types.ts`. The browser Web Speech API implementation can be replaced or supplemented with a server-side fallback later without touching UI callers.

## Deterministic layered auto layout

When a command creates two or more shapes, `layoutNewElements()` in `lib/layout/auto-layout.ts` assigns nodes to horizontal layers (handling chains, fan-out/fan-in branches, and cycles) and places new diagrams below existing content on non-empty canvases. Layout stays deterministic and testable with Vitest instead of relying on LLM coordinates.

## Single-step undo per command

Each command collects all created or modified elements and commits them in one `excalidrawAPI.updateScene({ elements, captureUpdate: "IMMEDIATELY" })` call. One `Ctrl+Z` undoes the entire command cleanly.

## Local-first storage

No accounts or database are required for v1. Both the active scene elements (`voice-canvas-scene`) and theme preference (`voice-canvas-theme`) persist in `localStorage`, with an inline pre-paint script preventing theme flash on refresh.

## Quiet interface tokens

All interface styling uses the neutral light and dark tokens in `DESIGN.md` — single accent, muted red reserved only for the recording state, crisp 1px borders, no gradients, no glows, and plain short copy so Excalidraw's hand-drawn canvas remains the visual focus.
