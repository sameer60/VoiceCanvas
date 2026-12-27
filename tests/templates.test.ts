import { describe, expect, it, vi } from "vitest";
import {
  buildCanvasSnapshot,
  CommandResponseSchema,
  executeActions,
  parseActionsFromUnknown,
  type ExcalidrawApiLike,
  type ExcalidrawElementSkeletonLike,
  type ExcalidrawSceneElementLike,
} from "@/lib/actions";
import { DIAGRAM_TEMPLATES, getTemplateById } from "@/lib/templates";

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

  const updateScene = vi.fn(
    (sceneData: {
      elements?: readonly ExcalidrawSceneElementLike[];
      captureUpdate?: "IMMEDIATELY" | "EVENTUALLY" | "NEVER";
    }) => {
      if (sceneData.elements) {
        elements = sceneData.elements;
      }
    },
  );

  const api: ExcalidrawApiLike = {
    getSceneElements: () => elements,
    getAppState: () => ({
      scrollX: 0,
      scrollY: 0,
      zoom: { value: 1 },
      width: 1280,
      height: 800,
      selectedElementIds: {},
    }),
    updateScene,
  };

  return {
    api,
    updateScene,
    getElements: () => elements,
  };
}

function boxesOverlap(
  a: { x: number; y: number; width: number; height: number },
  b: { x: number; y: number; width: number; height: number },
): boolean {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

describe("DIAGRAM_TEMPLATES", () => {
  it("contains all four planned templates with unique ids", () => {
    const ids = DIAGRAM_TEMPLATES.map((template) => template.id);
    expect(ids).toEqual([
      "three-tier-app",
      "microservices",
      "ci-pipeline",
      "auth-flow",
    ]);
    expect(new Set(ids).size).toBe(ids.length);
    expect(getTemplateById("three-tier-app")?.name).toBe("Three-tier app");
    expect(getTemplateById("missing")).toBeUndefined();
  });

  it("validates every template against CommandResponseSchema and DiagramActionSchema", () => {
    for (const template of DIAGRAM_TEMPLATES) {
      const parsed = parseActionsFromUnknown({ actions: template.actions });
      expect(parsed.droppedCount).toBe(0);
      expect(parsed.actions).toHaveLength(template.actions.length);

      const response = CommandResponseSchema.safeParse({
        actions: template.actions,
        droppedCount: 0,
      });
      expect(response.success).toBe(true);
    }
  });

  it("references only valid shape ids in every template arrow", () => {
    for (const template of DIAGRAM_TEMPLATES) {
      const shapeIds = new Set(
        template.actions
          .filter((action) => action.type === "add_shape")
          .map((action) => action.id),
      );
      const arrows = template.actions.filter(
        (action) => action.type === "add_arrow",
      );
      expect(arrows.length).toBeGreaterThan(0);

      for (const arrow of arrows) {
        expect(shapeIds.has(arrow.from)).toBe(true);
        expect(shapeIds.has(arrow.to)).toBe(true);
      }
    }
  });

  it("executes each template into a single undoable step with non-overlapping shapes", () => {
    for (const template of DIAGRAM_TEMPLATES) {
      const fake = createFakeApi();
      const result = executeActions(fake.api, template.actions, mockConverter);

      expect(result.droppedCount).toBe(0);
      expect(result.appliedCount).toBe(template.actions.length);
      expect(fake.updateScene).toHaveBeenCalledTimes(1);
      expect(fake.updateScene).toHaveBeenCalledWith(
        expect.objectContaining({ captureUpdate: "IMMEDIATELY" }),
      );

      const snapshot = buildCanvasSnapshot(fake.getElements());
      const expectedShapes = template.actions.filter(
        (action) => action.type === "add_shape",
      );
      const expectedArrows = template.actions.filter(
        (action) => action.type === "add_arrow",
      );
      const actualShapes = snapshot.elements.filter(
        (element) => element.type !== "arrow",
      );
      const actualArrows = snapshot.elements.filter(
        (element) => element.type === "arrow",
      );

      expect(actualShapes).toHaveLength(expectedShapes.length);
      expect(actualArrows).toHaveLength(expectedArrows.length);

      for (let i = 0; i < actualShapes.length; i += 1) {
        for (let j = i + 1; j < actualShapes.length; j += 1) {
          expect(boxesOverlap(actualShapes[i]!, actualShapes[j]!)).toBe(false);
        }
      }
    }
  });

  it("places templates below existing content on a non-empty canvas", () => {
    const existingBottom = 260;
    const existing: ExcalidrawSceneElementLike[] = [
      {
        id: "existing-box",
        type: "rectangle",
        x: 100,
        y: 100,
        width: 180,
        height: 160,
      },
    ];

    const fake = createFakeApi(existing);
    const template = getTemplateById("three-tier-app")!;
    const result = executeActions(fake.api, template.actions, mockConverter);

    expect(result.droppedCount).toBe(0);
    const snapshot = buildCanvasSnapshot(fake.getElements());
    const insertedShapes = snapshot.elements.filter(
      (element) => element.id !== "existing-box" && element.type !== "arrow",
    );

    expect(insertedShapes.length).toBe(5);
    for (const shape of insertedShapes) {
      expect(shape.y).toBeGreaterThanOrEqual(existingBottom);
    }
  });
});
