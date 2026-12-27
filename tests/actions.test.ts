import { describe, expect, it, vi } from "vitest";
import {
  buildCanvasSnapshot,
  executeActions,
  parseActionsFromUnknown,
  resolveTarget,
  type ExcalidrawApiLike,
  type ExcalidrawElementSkeletonLike,
  type ExcalidrawSceneElementLike,
} from "@/lib/actions";

function mockConverter(
  skeletons: ExcalidrawElementSkeletonLike[],
): ExcalidrawSceneElementLike[] {
  let seq = 0;
  return skeletons.flatMap((skeleton): ExcalidrawSceneElementLike[] => {
    seq += 1;
    if (skeleton.type === "arrow") {
      return [
        {
          id: `arrow-${seq}`,
          type: "arrow",
          x: skeleton.x,
          y: skeleton.y,
          width: skeleton.width,
          height: skeleton.height,
          startBinding: { elementId: skeleton.start.id },
          endBinding: { elementId: skeleton.end.id },
        },
      ];
    }
    if (skeleton.type === "text") {
      return [
        {
          id: `text-${seq}`,
          type: "text",
          x: skeleton.x,
          y: skeleton.y,
          width: 80,
          height: 20,
          text: skeleton.text,
        },
      ];
    }
    if (skeleton.type === "line") {
      return [
        {
          id: `line-${seq}`,
          type: "line",
          x: skeleton.x,
          y: skeleton.y,
          width: skeleton.width,
          height: skeleton.height,
          strokeColor: skeleton.strokeColor,
          backgroundColor: skeleton.backgroundColor,
          groupIds: skeleton.groupIds,
          customData: skeleton.customData as unknown as Record<string, unknown>,
        },
      ];
    }
    const base: ExcalidrawSceneElementLike = {
      id: `shape-${seq}`,
      type: skeleton.type,
      x: skeleton.x,
      y: skeleton.y,
      width: skeleton.width,
      height: skeleton.height,
      backgroundColor: skeleton.backgroundColor,
      strokeColor: skeleton.strokeColor,
    };
    if ("label" in skeleton && skeleton.label) {
      return [
        base,
        {
          id: `label-${seq}`,
          type: "text",
          containerId: `shape-${seq}`,
          x: skeleton.x + 10,
          y: skeleton.y + 10,
          width: 80,
          height: 20,
          text: skeleton.label.text,
          originalText: skeleton.label.text,
        },
      ];
    }
    return [base];
  });
}

describe("parseActionsFromUnknown", () => {
  it("parses all seven supported action types", () => {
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
          type: "add_arrow",
          from: "client",
          to: "api",
          label: "HTTPS",
        },
        {
          type: "update_element",
          target: "api",
          color: "#DBEAFE",
          label: "Gateway",
        },
        {
          type: "move_element",
          target: "api",
          direction: "right",
          distance: 100,
        },
        {
          type: "delete_element",
          target: "old",
        },
        {
          type: "insert_between",
          from: "api",
          to: "db",
          shape: { id: "cache", shape: "rectangle", label: "Cache" },
        },
        {
          type: "clarify",
          question: "Which side should I place it on?",
        },
      ],
    });

    expect(result.actions).toHaveLength(7);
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
          shape: "hexagon",
          label: "Nope",
        },
        {
          type: "add_shape",
          id: "db",
          shape: "ellipse",
          label: "Database",
        },
      ],
    });

    expect(result.actions).toEqual([
      {
        type: "add_shape",
        id: "db",
        shape: "ellipse",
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

describe("resolveTarget", () => {
  const scene: ExcalidrawSceneElementLike[] = [
    {
      id: "box-1",
      type: "rectangle",
      x: 0,
      y: 0,
      width: 180,
      height: 80,
    },
    {
      id: "lbl-1",
      type: "text",
      containerId: "box-1",
      text: "Database",
      x: 0,
      y: 0,
      width: 60,
      height: 20,
    },
    {
      id: "box-2",
      type: "rectangle",
      x: 200,
      y: 0,
      width: 180,
      height: 80,
    },
    {
      id: "lbl-2",
      type: "text",
      containerId: "box-2",
      text: "API server",
      x: 200,
      y: 0,
      width: 60,
      height: 20,
    },
  ];

  it("resolves temp ids, exact ids, normalized labels, and selection", () => {
    const temp = new Map([["tmp_db", "box-1"]]);
    expect(resolveTarget("tmp_db", scene, temp, [])).toEqual({
      ok: true,
      id: "box-1",
    });
    expect(resolveTarget("box-2", scene, temp, [])).toEqual({
      ok: true,
      id: "box-2",
    });
    expect(resolveTarget("the database", scene, temp, [])).toEqual({
      ok: true,
      id: "box-1",
    });
    expect(resolveTarget("selection", scene, temp, ["box-2"])).toEqual({
      ok: true,
      id: "box-2",
    });
  });

  it("reports ambiguous selection and missing targets", () => {
    const temp = new Map<string, string>();
    expect(resolveTarget("selection", scene, temp, ["box-1", "box-2"])).toEqual(
      { ok: false, reason: "ambiguous" },
    );
    expect(resolveTarget("cache", scene, temp, [])).toEqual({
      ok: false,
      reason: "not_found",
    });
  });
});

describe("buildCanvasSnapshot", () => {
  it("includes bound labels, colors, arrow endpoints, and omits deleted items", () => {
    const snapshot = buildCanvasSnapshot(
      [
        {
          id: "box-1",
          type: "rectangle",
          backgroundColor: "#DBEAFE",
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
          id: "arr-1",
          type: "arrow",
          x: 280,
          y: 240,
          width: 100,
          height: 0,
          startBinding: { elementId: "box-1" },
          endBinding: { elementId: "box-2" },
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
          color: "#DBEAFE",
          x: 100,
          y: 201,
          width: 180,
          height: 80,
        },
        {
          id: "arr-1",
          type: "arrow",
          x: 280,
          y: 240,
          width: 100,
          height: 0,
          startId: "box-1",
          endId: "box-2",
        },
      ],
      selectedIds: ["box-1"],
    });
  });
});

describe("executeActions", () => {
  it("creates two shapes and connects them with an arrow using temp ids", () => {
    const updateScene = vi.fn();
    const api: ExcalidrawApiLike = {
      getSceneElements: () => [],
      getAppState: () => ({ width: 1000, height: 800, zoom: { value: 1 } }),
      updateScene,
    };

    const result = executeActions(
      api,
      [
        {
          type: "add_shape",
          id: "client",
          shape: "rectangle",
          label: "Client",
          position: "left",
        },
        {
          type: "add_shape",
          id: "api",
          shape: "rectangle",
          label: "API server",
          position: "right",
        },
        {
          type: "add_arrow",
          from: "client",
          to: "api",
        },
      ],
      mockConverter,
    );

    expect(result.appliedCount).toBe(3);
    expect(result.droppedCount).toBe(0);
    expect(updateScene).toHaveBeenCalledTimes(1);
    expect(updateScene.mock.calls[0]?.[0].captureUpdate).toBe("IMMEDIATELY");
    const updatedElements = updateScene.mock.calls[0]?.[0]
      .elements as ExcalidrawSceneElementLike[];
    const arrow = updatedElements.find((el) => el.type === "arrow");
    expect(arrow?.startBinding?.elementId).toBeDefined();
    expect(arrow?.endBinding?.elementId).toBeDefined();
  });

  it("updates color/label, moves element with its bound label, and deletes connected arrows", () => {
    const initial: ExcalidrawSceneElementLike[] = [
      {
        id: "api",
        type: "rectangle",
        x: 100,
        y: 100,
        width: 180,
        height: 80,
        backgroundColor: "#FFFFFF",
      },
      {
        id: "api-lbl",
        type: "text",
        containerId: "api",
        text: "API",
        x: 120,
        y: 120,
        width: 40,
        height: 20,
      },
      {
        id: "arr-1",
        type: "arrow",
        x: 280,
        y: 140,
        width: 100,
        height: 0,
        startBinding: { elementId: "api" },
        endBinding: { elementId: "db" },
      },
    ];

    const updateScene = vi.fn();
    const api: ExcalidrawApiLike = {
      getSceneElements: () => initial,
      getAppState: () => ({ selectedElementIds: { api: true } }),
      updateScene,
    };

    const result = executeActions(
      api,
      [
        {
          type: "update_element",
          target: "selection",
          label: "Gateway",
          color: "#DBEAFE",
        },
        {
          type: "move_element",
          target: "Gateway",
          direction: "right",
          distance: 50,
        },
      ],
      mockConverter,
    );

    expect(result.appliedCount).toBe(2);
    const updated = updateScene.mock.calls[0]?.[0]
      .elements as ExcalidrawSceneElementLike[];
    expect(updated.find((el) => el.id === "api")?.x).toBe(150);
    expect(updated.find((el) => el.id === "api")?.backgroundColor).toBe(
      "#DBEAFE",
    );
    expect(updated.find((el) => el.id === "api-lbl")?.text).toBe("Gateway");
    expect(updated.find((el) => el.id === "api-lbl")?.x).toBe(170);

    const deleteScene = vi.fn();
    executeActions(
      { ...api, updateScene: deleteScene },
      [{ type: "delete_element", target: "api" }],
      mockConverter,
    );
    const afterDelete = deleteScene.mock.calls[0]?.[0]
      .elements as ExcalidrawSceneElementLike[];
    expect(afterDelete.every((el) => el.isDeleted === true)).toBe(true);
  });

  it("rewires direct arrows when executing insert_between", () => {
    const initial: ExcalidrawSceneElementLike[] = [
      { id: "api", type: "rectangle", x: 0, y: 0, width: 180, height: 80 },
      {
        id: "api-lbl",
        type: "text",
        containerId: "api",
        text: "API",
        x: 10,
        y: 10,
        width: 40,
        height: 20,
      },
      { id: "db", type: "rectangle", x: 500, y: 0, width: 180, height: 80 },
      {
        id: "db-lbl",
        type: "text",
        containerId: "db",
        text: "Database",
        x: 510,
        y: 10,
        width: 60,
        height: 20,
      },
      {
        id: "old-arrow",
        type: "arrow",
        x: 180,
        y: 40,
        width: 320,
        height: 0,
        startBinding: { elementId: "api" },
        endBinding: { elementId: "db" },
      },
    ];

    const updateScene = vi.fn();
    const result = executeActions(
      {
        getSceneElements: () => initial,
        getAppState: () => ({}),
        updateScene,
      },
      [
        {
          type: "insert_between",
          from: "API",
          to: "Database",
          shape: { id: "cache", shape: "rectangle", label: "Cache" },
        },
      ],
      mockConverter,
    );

    expect(result.appliedCount).toBe(1);
    const updated = updateScene.mock.calls[0]?.[0]
      .elements as ExcalidrawSceneElementLike[];
    expect(updated.find((el) => el.id === "old-arrow")?.isDeleted).toBe(true);
    const activeArrows = updated.filter(
      (el) => el.type === "arrow" && !el.isDeleted,
    );
    expect(activeArrows).toHaveLength(2);
    expect(activeArrows[0]?.startBinding?.elementId).toBe("api");
    expect(activeArrows[1]?.endBinding?.elementId).toBe("db");
  });

  it("pushes close elements apart on insert_between so shapes do not overlap and arrows point forward", () => {
    const initial: ExcalidrawSceneElementLike[] = [
      { id: "api", type: "rectangle", x: 200, y: 100, width: 180, height: 80 },
      {
        id: "api-lbl",
        type: "text",
        containerId: "api",
        text: "API server",
        x: 210,
        y: 120,
        width: 80,
        height: 20,
      },
      { id: "db", type: "rectangle", x: 430, y: 100, width: 180, height: 80 },
      {
        id: "db-lbl",
        type: "text",
        containerId: "db",
        text: "Database",
        x: 440,
        y: 120,
        width: 80,
        height: 20,
      },
    ];

    const updateScene = vi.fn();
    executeActions(
      {
        getSceneElements: () => initial,
        getAppState: () => ({}),
        updateScene,
      },
      [
        {
          type: "insert_between",
          from: "API server",
          to: "Database",
          shape: { id: "cache", shape: "rectangle", label: "Cache" },
        },
      ],
      mockConverter,
    );

    const updated = updateScene.mock.calls[0]?.[0]
      .elements as ExcalidrawSceneElementLike[];
    const api = updated.find((el) => el.id === "api")!;
    const db = updated.find((el) => el.id === "db")!;
    const cache = updated.find(
      (el) => el.type === "rectangle" && el.id !== "api" && el.id !== "db",
    )!;
    const arrows = updated.filter((el) => el.type === "arrow" && !el.isDeleted);

    expect(cache.x).toBeGreaterThanOrEqual(api.x + api.width);
    expect(db.x).toBeGreaterThanOrEqual(cache.x + cache.width);
    expect(arrows).toHaveLength(2);
    expect(arrows[0]?.width).toBeGreaterThan(0);
    expect(arrows[1]?.width).toBeGreaterThan(0);
  });

  it("drops unresolved targets safely and returns clarify without mutating", () => {
    const updateScene = vi.fn();
    const api: ExcalidrawApiLike = {
      getSceneElements: () => [],
      getAppState: () => ({}),
      updateScene,
    };

    const missed = executeActions(
      api,
      [{ type: "delete_element", target: "ghost" }],
      mockConverter,
    );
    expect(missed.appliedCount).toBe(0);
    expect(missed.droppedCount).toBe(1);
    expect(updateScene).not.toHaveBeenCalled();

    const clarified = executeActions(
      api,
      [{ type: "clarify", question: "Which box should I delete?" }],
      mockConverter,
    );
    expect(clarified.clarifyQuestion).toBe("Which box should I delete?");
    expect(updateScene).not.toHaveBeenCalled();
  });

  it("deletes multiple selected elements and selects all elements", () => {
    const initial: ExcalidrawSceneElementLike[] = [
      { id: "a", type: "rectangle", x: 0, y: 0, width: 180, height: 80 },
      {
        id: "a-lbl",
        type: "text",
        containerId: "a",
        text: "A",
        x: 10,
        y: 10,
        width: 20,
        height: 20,
      },
      { id: "b", type: "rectangle", x: 300, y: 0, width: 180, height: 80 },
      {
        id: "b-lbl",
        type: "text",
        containerId: "b",
        text: "B",
        x: 310,
        y: 10,
        width: 20,
        height: 20,
      },
    ];

    const selectScene = vi.fn();
    const selectRes = executeActions(
      {
        getSceneElements: () => initial,
        getAppState: () => ({}),
        updateScene: selectScene,
      },
      [{ type: "select_elements", target: "all" }],
      mockConverter,
    );
    expect(selectRes.appliedCount).toBe(1);
    expect(selectScene).toHaveBeenCalledWith({
      appState: { selectedElementIds: { a: true, b: true } },
      captureUpdate: "IMMEDIATELY",
    });

    const deleteScene = vi.fn();
    const deleteRes = executeActions(
      {
        getSceneElements: () => initial,
        getAppState: () => ({ selectedElementIds: { a: true, b: true } }),
        updateScene: deleteScene,
      },
      [{ type: "delete_element", target: "selection" }],
      mockConverter,
    );
    expect(deleteRes.appliedCount).toBe(1);
    expect(deleteRes.droppedCount).toBe(0);
    const afterDelete = deleteScene.mock.calls[0]?.[0]
      .elements as ExcalidrawSceneElementLike[];
    expect(afterDelete.every((el) => el.isDeleted === true)).toBe(true);
    expect(deleteScene.mock.calls[0]?.[0].appState).toEqual({
      selectedElementIds: {},
    });
  });

  it("parses and returns set_theme without mutating canvas elements", () => {
    const parsed = parseActionsFromUnknown({
      actions: [{ type: "set_theme", theme: "dark" }],
    });
    expect(parsed.droppedCount).toBe(0);
    expect(parsed.actions).toEqual([{ type: "set_theme", theme: "dark" }]);

    const updateScene = vi.fn();
    const res = executeActions(
      {
        getSceneElements: () => [],
        getAppState: () => ({}),
        updateScene,
      },
      parsed.actions,
      mockConverter,
    );

    expect(res.appliedCount).toBe(1);
    expect(res.droppedCount).toBe(0);
    expect(res.nextTheme).toBe("dark");
    expect(updateScene).not.toHaveBeenCalled();
  });
});
