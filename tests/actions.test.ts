import { describe, expect, it, vi } from "vitest";
import {
  buildCanvasSnapshot,
  executeActions,
  parseActionsFromUnknown,
  type ExcalidrawApiLike,
  type ExcalidrawSceneElementLike,
} from "@/lib/actions";

describe("parseActionsFromUnknown", () => {
  it("parses valid add_shape and clarify actions", () => {
    const result = parseActionsFromUnknown({
      actions: [
        {
          type: "add_shape",
          id: "api",
          shape: "rectangle",
          label: "API server",
          position: "center",
        },
        {
          type: "clarify",
          question: "Which side should I place it on?",
        },
      ],
    });

    expect(result.actions).toHaveLength(2);
    expect(result.droppedCount).toBe(0);
    expect(result.errors).toEqual([]);
  });

  it("drops unknown or invalid actions and reports them", () => {
    const result = parseActionsFromUnknown({
      actions: [
        { type: "delete_everything" },
        {
          type: "add_shape",
          id: "bad",
          shape: "rectangle",
          label: "",
        },
        {
          type: "add_shape",
          id: "db",
          shape: "rectangle",
          label: "Database",
        },
      ],
    });

    expect(result.actions).toEqual([
      {
        type: "add_shape",
        id: "db",
        shape: "rectangle",
        label: "Database",
      },
    ]);
    expect(result.droppedCount).toBe(2);
    expect(result.errors).toHaveLength(2);
  });

  it("handles non-array responses safely", () => {
    const result = parseActionsFromUnknown({ notActions: true });
    expect(result.actions).toEqual([]);
    expect(result.droppedCount).toBe(1);
  });
});

describe("buildCanvasSnapshot", () => {
  it("keeps compact element info, attaches bound labels, and omits deleted items", () => {
    const snapshot = buildCanvasSnapshot(
      [
        {
          id: "box-1",
          type: "rectangle",
          x: 100.4,
          y: 200.6,
          width: 180.2,
          height: 80.1,
        },
        {
          id: "text-1",
          type: "text",
          containerId: "box-1",
          text: "  API server  ",
          x: 110,
          y: 220,
          width: 80,
          height: 20,
        },
        {
          id: "deleted-1",
          type: "rectangle",
          isDeleted: true,
          x: 0,
          y: 0,
          width: 10,
          height: 10,
        },
      ],
      { selectedElementIds: { "box-1": true, "deleted-1": false } },
    );

    expect(snapshot).toEqual({
      elements: [
        {
          id: "box-1",
          type: "rectangle",
          label: "API server",
          x: 100,
          y: 201,
          width: 180,
          height: 80,
        },
      ],
      selectedIds: ["box-1"],
    });
  });
});

describe("executeActions", () => {
  it("creates a labelled rectangle via the Excalidraw imperative API", () => {
    const updateScene = vi.fn();
    const scrollToContent = vi.fn();
    const existing: ExcalidrawSceneElementLike[] = [{ id: "existing-1" }];

    const api: ExcalidrawApiLike = {
      getSceneElements: () => existing,
      getAppState: () => ({
        scrollX: 0,
        scrollY: 0,
        zoom: { value: 1 },
        width: 1000,
        height: 800,
      }),
      updateScene,
      scrollToContent,
    };

    const result = executeActions(
      api,
      [
        {
          type: "add_shape",
          id: "api",
          shape: "rectangle",
          label: "API server",
          position: "center",
        },
      ],
      (skeletons) =>
        skeletons.map((skeleton, index) => ({
          id: `new-${index}`,
          label: skeleton.label.text,
        })),
    );

    expect(result).toEqual({
      createdCount: 1,
      clarifyQuestion: null,
      droppedCount: 0,
    });
    expect(updateScene).toHaveBeenCalledTimes(1);
    expect(updateScene).toHaveBeenCalledWith({
      elements: [{ id: "existing-1" }, { id: "new-0", label: "API server" }],
    });
    expect(scrollToContent).toHaveBeenCalledTimes(1);
  });

  it("returns clarifyQuestion without mutating the canvas", () => {
    const updateScene = vi.fn();
    const api: ExcalidrawApiLike = {
      getSceneElements: () => [],
      getAppState: () => ({}),
      updateScene,
    };

    const result = executeActions(
      api,
      [{ type: "clarify", question: "What should I label the box?" }],
      () => [],
    );

    expect(result).toEqual({
      createdCount: 0,
      clarifyQuestion: "What should I label the box?",
      droppedCount: 0,
    });
    expect(updateScene).not.toHaveBeenCalled();
  });
});
