import { describe, expect, it } from "vitest";
import { cn } from "@/lib/utils";

describe("cn", () => {
  it("merges conditional classes and resolves Tailwind conflicts", () => {
    expect(cn("px-2", false && "px-4", "px-3", "text-text")).toBe(
      "px-3 text-text",
    );
  });
});
