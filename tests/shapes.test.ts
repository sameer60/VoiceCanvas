import { describe, expect, it, vi } from "vitest";
import {
  buildCanvasSnapshot,
  buildCompositeShapeSkeletons,
  executeActions,
  getCustomData,
  getShapeDimensions,
  isCompositeShape,
  parseActionsFromUnknown,
  resolveTarget,
  type CompositeShapeKind,
  type ExcalidrawApiLike,
  type ExcalidrawElementSkeletonLike,
  type ExcalidrawSceneElementLike,
} from "@/lib/actions";

let idSeq = 0;

function mockConverter(
  skeletons: ExcalidrawElementSkeletonLike[],
): ExcalidrawSceneElementLike[] {
  return skeletons.flatMap((skeleton): ExcalidrawSceneElementLike[] => {
    idSeq += 1;
    if (skeleton.type === "arrow") {
      return [
        {
          id: `arrow-${idSeq}`,
          type: "arrow",
          x: skeleton.x,
          y: skeleton.y,
          width: skeleton.width ?? 0,
          height: skeleton.height ?? 0,
          startBinding: skeleton.start
            ? { elementId: skeleton.start.id }
            : null,
          endBinding: skeleton.end ? { elementId: skeleton.end.id } : null,
        },
      ];
    }

    const customData =
      "customData" in skeleton && skeleton.customData
        ? (skeleton.customData as unknown as Record<string, unknown>)
        : undefined;
    const groupIds = "groupIds" in skeleton ? skeleton.groupIds : undefined;

    if (skeleton.type === "text") {
      return [
        {
          id: `text-${idSeq}`,
          type: "text",
          x: skeleton.x,
          y: skeleton.y,
          width: 80,
          height: 20,
          text: skeleton.text,
          originalText: skeleton.text,
          strokeColor: skeleton.strokeColor,
          groupIds,
          customData,
        },
      ];
    }

    const el: ExcalidrawSceneElementLike = {
      id: `${skeleton.type}-${idSeq}`,
      type: skeleton.type,
      x: skeleton.x,
      y: skeleton.y,
      width: skeleton.width ?? 0,
      height: skeleton.height ?? 0,
      strokeColor: skeleton.strokeColor,
      backgroundColor: skeleton.backgroundColor,
      groupIds,
      customData,
    };

    if ("label" in skeleton && skeleton.label) {
      return [
        el,
        {
          id: `label-${idSeq}`,
          type: "text",
          containerId: el.id,
          x: skeleton.x + 10,
          y: skeleton.y + 10,
          width: 80,
          height: 20,
          text: skeleton.label.text,
          originalText: skeleton.label.text,
        },
      ];
    }

    return [el];
  });
}

function createFakeApi(initial: ExcalidrawSceneElementLike[] = []) {
  let elements: readonly ExcalidrawSceneElementLike[] = initial;
  let selectedElementIds: Record<string, boolean | undefined> = {};

  const updateScene = vi.fn(
    (sceneData: {
      elements?: readonly ExcalidrawSceneElementLike[];
      appState?: { selectedElementIds: Record<string, true> };
    }) => {
      if (sceneData.elements) {
        elements = sceneData.elements;
      }
      if (sceneData.appState) {
        selectedElementIds = sceneData.appState.selectedElementIds;
      }
    },
  );

  const api: ExcalidrawApiLike = {
    getSceneElements: () => elements,
    getAppState: () => ({
      scrollX: 0,
      scrollY: 0,
      zoom: { value: 1 },
      width: 1024,
      height: 768,
      selectedElementIds,
    }),
    updateScene,
  };

  return {
    api,
    updateScene,
    getElements: () => elements,
    getSelectedIds: () => selectedElementIds,
  };
}

describe("composite shapes", () => {
  const kinds: CompositeShapeKind[] = [
    "browser",
    "database",
    "server",
    "cloud",
    "queue",
  ];

  it("validates all composite shape kinds via Zod", () => {
    const parsed = parseActionsFromUnknown({
      actions: kinds.map((shape) => ({
        type: "add_shape",
        id: shape,
        shape,
        label: shape.toUpperCase(),
      })),
    });

    expect(parsed.droppedCount).toBe(0);
    expect(parsed.actions).toHaveLength(kinds.length);
  });

  it("identifies composite shapes and returns positive dimensions", () => {
    for (const kind of kinds) {
      expect(isCompositeShape(kind)).toBe(true);
      const dims = getShapeDimensions(kind);
      expect(dims.width).toBeGreaterThan(0);
      expect(dims.height).toBeGreaterThan(0);
    }
    expect(isCompositeShape("rectangle")).toBe(false);
    expect(isCompositeShape("ellipse")).toBe(false);
    expect(isCompositeShape("diamond")).toBe(false);
    expect(isCompositeShape("text")).toBe(false);
  });

  it("builds grouped skeletons with exactly one anchor and one label per shape", () => {
    for (const kind of kinds) {
      const skeletons = buildCompositeShapeSkeletons({
        kind,
        x: 100,
        y: 120,
        label: `My ${kind}`,
        groupId: `g-${kind}`,
      });

      expect(skeletons.length).toBeGreaterThanOrEqual(3);

      let anchors = 0;
      let labels = 0;

      for (const s of skeletons) {
        expect(s.groupIds).toEqual([`g-${kind}`]);
        expect(s.customData?.voiceCanvasGroup).toBe(`g-${kind}`);
        expect(s.customData?.voiceCanvasKind).toBe(kind);
        if (s.customData?.voiceCanvasRole === "anchor") {
          anchors += 1;
        }
        if (s.customData?.voiceCanvasRole === "label") {
          labels += 1;
        }
      }

      expect(anchors).toBe(1);
      expect(labels).toBe(1);
    }
  });

  it("collapses composite shapes to one snapshot entry and resolves by label", () => {
    const fake = createFakeApi();
    const res = executeActions(
      fake.api,
      [
        { type: "add_shape", id: "client", shape: "browser", label: "Browser" },
        { type: "add_shape", id: "db", shape: "database", label: "Database" },
        { type: "add_arrow", from: "client", to: "db" },
      ],
      mockConverter,
    );

    expect(res.appliedCount).toBe(3);
    expect(res.droppedCount).toBe(0);

    const snapshot = buildCanvasSnapshot(fake.getElements());
    expect(snapshot.elements).toHaveLength(3);

    const browserEntry = snapshot.elements.find((el) => el.label === "Browser");
    const dbEntry = snapshot.elements.find((el) => el.label === "Database");
    const arrowEntry = snapshot.elements.find((el) => el.type === "arrow");

    expect(browserEntry?.type).toBe("browser");
    expect(dbEntry?.type).toBe("database");
    expect(arrowEntry?.startId).toBe(browserEntry?.id);
    expect(arrowEntry?.endId).toBe(dbEntry?.id);

    const resolved = resolveTarget(
      "the database",
      fake.getElements(),
      new Map(),
      [],
    );
    expect(resolved).toEqual({ ok: true, id: dbEntry?.id });
  });

  it("moves, recolors, renames, selects, and deletes an entire composite group", () => {
    const fake = createFakeApi();
    executeActions(
      fake.api,
      [
        { type: "add_shape", id: "db", shape: "database", label: "Primary DB" },
        { type: "add_shape", id: "api", shape: "server", label: "API" },
        { type: "add_arrow", from: "api", to: "db" },
      ],
      mockConverter,
    );

    const beforeDbParts = fake
      .getElements()
      .filter(
        (el) =>
          getCustomData(el as { customData?: Record<string, unknown> })
            ?.voiceCanvasKind === "database",
      );
    const beforeXs = beforeDbParts.map((el) => el.x);

    executeActions(
      fake.api,
      [
        {
          type: "move_element",
          target: "Primary DB",
          direction: "right",
          distance: 50,
        },
        {
          type: "update_element",
          target: "Primary DB",
          color: "#DBEAFE",
          label: "Users DB",
        },
      ],
      mockConverter,
    );

    const afterDbParts = fake
      .getElements()
      .filter(
        (el) =>
          getCustomData(el as { customData?: Record<string, unknown> })
            ?.voiceCanvasKind === "database",
      );
    expect(afterDbParts.map((el) => el.x)).toEqual(beforeXs.map((x) => x + 50));

    const fillableParts = afterDbParts.filter(
      (el) =>
        getCustomData(el as { customData?: Record<string, unknown> })
          ?.voiceCanvasFillable,
    );
    expect(fillableParts.length).toBeGreaterThan(0);
    for (const part of fillableParts) {
      expect(part.backgroundColor).toBe("#DBEAFE");
    }

    const labelPart = fake
      .getElements()
      .find(
        (el) =>
          el.type === "text" &&
          afterDbParts.some(
            (part) =>
              getCustomData(part as { customData?: Record<string, unknown> })
                ?.voiceCanvasRole === "label" &&
              (el.containerId === part.id || el.id === part.id),
          ),
      );
    expect(labelPart?.text).toBe("Users DB");

    executeActions(
      fake.api,
      [{ type: "select_elements", target: "Users DB" }],
      mockConverter,
    );
    expect(Object.keys(fake.getSelectedIds()).length).toBeGreaterThanOrEqual(
      afterDbParts.length,
    );

    executeActions(
      fake.api,
      [{ type: "delete_element", target: "Users DB" }],
      mockConverter,
    );
    const activeSnapshot = buildCanvasSnapshot(fake.getElements());
    expect(activeSnapshot.elements.map((el) => el.label)).toEqual(["API"]);
  });
});
