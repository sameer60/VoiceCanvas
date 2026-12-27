import { describe, expect, it, vi } from "vitest";
import {
  buildCommandPrompt,
  generateActions,
  LlmProviderError,
} from "@/lib/llm";

describe("buildCommandPrompt", () => {
  it("fills snapshot, selection, examples, and command slots", () => {
    const prompt = buildCommandPrompt("Add a box called Auth", {
      elements: [
        {
          id: "api",
          type: "rectangle",
          label: "API",
          x: 0,
          y: 0,
          width: 180,
          height: 80,
        },
      ],
      selectedIds: ["api"],
    });

    expect(prompt).toContain("Add a box called Auth");
    expect(prompt).toContain('"id":"api"');
    expect(prompt).toContain('["api"]');
    expect(prompt).not.toContain("{{snapshot}}");
    expect(prompt).not.toContain("{{selection}}");
    expect(prompt).not.toContain("{{examples}}");
    expect(prompt).not.toContain("{{command}}");
  });

  it("documents semantic architecture shapes and examples", () => {
    const prompt = buildCommandPrompt("Draw a browser and a database", {
      elements: [],
      selectedIds: [],
    });

    for (const shape of ["browser", "database", "server", "cloud", "queue"]) {
      expect(prompt).toContain(`"${shape}"`);
    }
    expect(prompt).toContain('"shape":"browser","label":"Client"');
    expect(prompt).toContain('"shape":"database","label":"Database"');
    expect(prompt).toContain('"set_theme"');
  });
});

describe("generateActions", () => {
  it("retries once when the first reply is invalid JSON", async () => {
    const callModel = vi
      .fn<(prompt: string) => Promise<string>>()
      .mockResolvedValueOnce("not json")
      .mockResolvedValueOnce(
        JSON.stringify({
          actions: [
            {
              type: "add_shape",
              id: "auth",
              shape: "rectangle",
              label: "Auth service",
            },
          ],
        }),
      );

    const result = await generateActions({
      command: "Add a box called Auth service",
      snapshot: { elements: [], selectedIds: [] },
      callModel,
    });

    expect(callModel).toHaveBeenCalledTimes(2);
    expect(callModel.mock.calls[1]?.[0]).toContain(
      "Response was not valid JSON",
    );
    expect(result).toEqual({
      actions: [
        {
          type: "add_shape",
          id: "auth",
          shape: "rectangle",
          label: "Auth service",
        },
      ],
      droppedCount: 0,
    });
  });

  it("throws a user-facing error after two invalid responses", async () => {
    const callModel = vi
      .fn<(prompt: string) => Promise<string>>()
      .mockResolvedValue('{"actions":[{"type":"unknown"}]}');

    await expect(
      generateActions({
        command: "Do something weird",
        snapshot: { elements: [], selectedIds: [] },
        callModel,
      }),
    ).rejects.toThrow(LlmProviderError);

    expect(callModel).toHaveBeenCalledTimes(2);
  });
});
