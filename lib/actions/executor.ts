import { layoutNewElements, type LayoutPosition } from "@/lib/layout";
import { resolveTarget, resolveTargets } from "./resolve";
import type {
  AddShapeAction,
  DiagramAction,
  Direction,
  InsertBetweenShapeSpec,
} from "./schema";

const DEFAULT_WIDTH = 180;
const DEFAULT_HEIGHT = 80;
const DEFAULT_MOVE_DISTANCE = 120;
const DEFAULT_HORIZONTAL_STEP = 300;
const DEFAULT_VERTICAL_STEP = 180;
const MIN_INSERT_ARROW_GAP = 80;
const DEFAULT_STROKE = "#1C1917";
const DEFAULT_FILL = "#FFFFFF";
const OFFSET_STEP = 28;

export interface ArrowBindingLike {
  elementId: string;
}

export interface ExcalidrawSceneElementLike {
  id: string;
  type: string;
  x: number;
  y: number;
  width: number;
  height: number;
  backgroundColor?: string;
  strokeColor?: string;
  isDeleted?: boolean;
  containerId?: string | null;
  text?: string;
  originalText?: string;
  startBinding?: ArrowBindingLike | null;
  endBinding?: ArrowBindingLike | null;
}

export type ExcalidrawElementSkeletonLike =
  | {
      type: "rectangle" | "ellipse" | "diamond";
      x: number;
      y: number;
      width: number;
      height: number;
      strokeColor: string;
      backgroundColor: string;
      fillStyle: "solid";
      roundness?: { type: 3 };
      label: { text: string; fontSize: number };
    }
  | {
      type: "text";
      x: number;
      y: number;
      text: string;
      fontSize: number;
      strokeColor: string;
    }
  | {
      type: "arrow";
      x: number;
      y: number;
      width: number;
      height: number;
      strokeColor: string;
      points: [number, number][];
      start: { id: string };
      end: { id: string };
      endArrowhead: "arrow";
      label?: { text: string; fontSize: number };
    };

export interface ExcalidrawApiLike<
  TElement extends ExcalidrawSceneElementLike = ExcalidrawSceneElementLike,
> {
  getSceneElements: () => readonly TElement[];
  getAppState: () => {
    scrollX?: number;
    scrollY?: number;
    zoom?: { value: number };
    width?: number;
    height?: number;
    selectedElementIds?: Readonly<Record<string, boolean | undefined>>;
  };
  updateScene: (sceneData: {
    elements?: readonly TElement[];
    appState?: {
      selectedElementIds: Record<string, true>;
    };
    captureUpdate?: "IMMEDIATELY" | "EVENTUALLY" | "NEVER";
  }) => void;
  scrollToContent?: (
    target?: readonly TElement[],
    opts?: { fitToViewport?: boolean; animate?: boolean },
  ) => void;
}

export interface ExecutionResult {
  appliedCount: number;
  createdCount: number;
  clarifyQuestion: string | null;
  droppedCount: number;
  errors: string[];
}

function getViewportCenter(
  appState: ReturnType<ExcalidrawApiLike["getAppState"]>,
): { x: number; y: number } {
  const zoom = appState.zoom?.value ?? 1;
  const scrollX = appState.scrollX ?? 0;
  const scrollY = appState.scrollY ?? 0;
  const width = appState.width ?? 1024;
  const height = appState.height ?? 768;

  return {
    x: -scrollX + width / (2 * zoom),
    y: -scrollY + height / (2 * zoom),
  };
}

function getShapePosition(
  position: AddShapeAction["position"],
  center: { x: number; y: number },
  existing: readonly ExcalidrawSceneElementLike[],
): { x: number; y: number } {
  const baseX = center.x - DEFAULT_WIDTH / 2;
  const baseY = center.y - DEFAULT_HEIGHT / 2;

  switch (position) {
    case "left":
      return { x: baseX - DEFAULT_HORIZONTAL_STEP, y: baseY };
    case "right":
      return { x: baseX + DEFAULT_HORIZONTAL_STEP, y: baseY };
    case "top":
      return { x: baseX, y: baseY - DEFAULT_VERTICAL_STEP };
    case "bottom":
      return { x: baseX, y: baseY + DEFAULT_VERTICAL_STEP };
    case "center":
    default: {
      const collides = existing.some(
        (el) =>
          !el.isDeleted &&
          !(el.type === "text" && el.containerId) &&
          Math.abs(el.x - baseX) < DEFAULT_WIDTH / 2 &&
          Math.abs(el.y - baseY) < DEFAULT_HEIGHT / 2,
      );
      if (!collides) {
        return { x: baseX, y: baseY };
      }
      const activeCount = existing.filter(
        (el) => !el.isDeleted && !(el.type === "text" && el.containerId),
      ).length;
      const offset = (activeCount % 5) * OFFSET_STEP;
      return { x: baseX + offset, y: baseY + offset };
    }
  }
}

function buildShapeSkeleton(
  action: AddShapeAction,
  center: { x: number; y: number },
  existing: readonly ExcalidrawSceneElementLike[],
  overridePosition?: LayoutPosition,
): ExcalidrawElementSkeletonLike {
  const { x, y } =
    overridePosition ?? getShapePosition(action.position, center, existing);

  if (action.shape === "text") {
    return {
      type: "text",
      x,
      y,
      text: action.label,
      fontSize: 16,
      strokeColor: action.strokeColor ?? DEFAULT_STROKE,
    };
  }

  return {
    type: action.shape,
    x,
    y,
    width: DEFAULT_WIDTH,
    height: DEFAULT_HEIGHT,
    strokeColor: action.strokeColor ?? DEFAULT_STROKE,
    backgroundColor: action.color ?? DEFAULT_FILL,
    fillStyle: "solid",
    ...(action.shape === "rectangle" ? { roundness: { type: 3 } } : {}),
    label: {
      text: action.label,
      fontSize: 16,
    },
  };
}

function buildMidpointShapeSkeleton(
  spec: InsertBetweenShapeSpec,
  from: ExcalidrawSceneElementLike,
  to: ExcalidrawSceneElementLike,
): ExcalidrawElementSkeletonLike {
  const midX = (from.x + from.width / 2 + (to.x + to.width / 2)) / 2;
  const midY = (from.y + from.height / 2 + (to.y + to.height / 2)) / 2;

  return {
    type: spec.shape,
    x: midX - DEFAULT_WIDTH / 2,
    y: midY - DEFAULT_HEIGHT / 2,
    width: DEFAULT_WIDTH,
    height: DEFAULT_HEIGHT,
    strokeColor: spec.strokeColor ?? DEFAULT_STROKE,
    backgroundColor: spec.color ?? DEFAULT_FILL,
    fillStyle: "solid",
    ...(spec.shape === "rectangle" ? { roundness: { type: 3 } } : {}),
    label: {
      text: spec.label,
      fontSize: 16,
    },
  };
}

function buildArrowSkeleton(
  from: ExcalidrawSceneElementLike,
  to: ExcalidrawSceneElementLike,
  label?: string,
): ExcalidrawElementSkeletonLike {
  const fromCx = from.x + from.width / 2;
  const fromCy = from.y + from.height / 2;
  const toCx = to.x + to.width / 2;
  const toCy = to.y + to.height / 2;

  const dx = toCx - fromCx;
  const dy = toCy - fromCy;

  let startX = fromCx;
  let startY = fromCy;
  let endX = toCx;
  let endY = toCy;

  if (Math.abs(dx) >= Math.abs(dy)) {
    const dir = dx >= 0 ? 1 : -1;
    startX = fromCx + dir * (from.width / 2);
    endX = toCx - dir * (to.width / 2);
  } else {
    const dir = dy >= 0 ? 1 : -1;
    startY = fromCy + dir * (from.height / 2);
    endY = toCy - dir * (to.height / 2);
  }

  return {
    type: "arrow",
    x: startX,
    y: startY,
    width: endX - startX,
    height: endY - startY,
    strokeColor: DEFAULT_STROKE,
    points: [
      [0, 0],
      [endX - startX, endY - startY],
    ],
    start: { id: from.id },
    end: { id: to.id },
    endArrowhead: "arrow",
    ...(label ? { label: { text: label, fontSize: 14 } } : {}),
  };
}

function directionDelta(
  direction: Direction,
  distance: number,
): { dx: number; dy: number } {
  switch (direction) {
    case "left":
      return { dx: -distance, dy: 0 };
    case "right":
      return { dx: distance, dy: 0 };
    case "up":
      return { dx: 0, dy: -distance };
    case "down":
      return { dx: 0, dy: distance };
  }
}

export function buildRectangleSkeleton(
  action: AddShapeAction,
  center: { x: number; y: number },
  existingCount: number,
): ExcalidrawElementSkeletonLike {
  const dummyExisting: ExcalidrawSceneElementLike[] = [];
  if (existingCount > 0 && !action.position) {
    dummyExisting.push({
      id: "existing",
      type: "rectangle",
      x: center.x - DEFAULT_WIDTH / 2,
      y: center.y - DEFAULT_HEIGHT / 2,
      width: DEFAULT_WIDTH,
      height: DEFAULT_HEIGHT,
    });
  }
  return buildShapeSkeleton(action, center, dummyExisting);
}

function findPrimaryCreated<TElement extends ExcalidrawSceneElementLike>(
  created: readonly TElement[],
): TElement | undefined {
  return created.find((el) => !(el.type === "text" && el.containerId));
}

export function executeActions<TElement extends ExcalidrawSceneElementLike>(
  api: ExcalidrawApiLike<TElement>,
  actions: readonly DiagramAction[],
  convertElements: (
    skeletons: ExcalidrawElementSkeletonLike[],
  ) => readonly TElement[],
): ExecutionResult {
  const appState = api.getAppState();
  const center = getViewportCenter(appState);
  const selectedIds = Object.entries(appState.selectedElementIds ?? {})
    .filter(([, selected]) => Boolean(selected))
    .map(([id]) => id);

  let working: TElement[] = [...api.getSceneElements()];
  const createdAll: TElement[] = [];
  const tempIds = new Map<string, string>();

  // Pre-compute layered auto layout when a command creates multiple shapes.
  const newShapeActions = actions.filter(
    (action): action is AddShapeAction =>
      action.type === "add_shape" && action.shape !== "text",
  );
  const autoPositions =
    newShapeActions.length >= 2
      ? layoutNewElements(
          newShapeActions.map((action) => ({
            id: action.id,
            width: DEFAULT_WIDTH,
            height: DEFAULT_HEIGHT,
          })),
          actions
            .filter(
              (
                action,
              ): action is Extract<DiagramAction, { type: "add_arrow" }> =>
                action.type === "add_arrow",
            )
            .map((action) => ({ from: action.from, to: action.to })),
          {
            center,
            existingBounds: working
              .filter(
                (el) =>
                  !el.isDeleted && !(el.type === "text" && el.containerId),
              )
              .map((el) => ({
                x: el.x,
                y: el.y,
                width: el.width,
                height: el.height,
              })),
          },
        )
      : new Map<string, LayoutPosition>();

  let appliedCount = 0;
  let createdCount = 0;
  let droppedCount = 0;
  let clarifyQuestion: string | null = null;
  let mutated = false;
  let nextSelectedIds: Record<string, true> | undefined;
  const errors: string[] = [];

  for (const action of actions) {
    if (action.type === "clarify") {
      clarifyQuestion = action.question;
      continue;
    }

    if (action.type === "add_shape") {
      const skeleton = buildShapeSkeleton(
        action,
        center,
        working,
        autoPositions.get(action.id),
      );
      const converted = convertElements([skeleton]);
      working = [...working, ...converted];
      createdAll.push(...converted);
      const primary = findPrimaryCreated(converted);
      if (primary) {
        tempIds.set(action.id, primary.id);
      }
      appliedCount += 1;
      createdCount += 1;
      mutated = true;
      continue;
    }

    if (action.type === "add_arrow") {
      const fromRes = resolveTarget(action.from, working, tempIds, selectedIds);
      const toRes = resolveTarget(action.to, working, tempIds, selectedIds);
      if (!fromRes.ok || !toRes.ok) {
        droppedCount += 1;
        errors.push(
          `Could not find arrow endpoints for "${action.from}" -> "${action.to}".`,
        );
        continue;
      }
      const fromEl = working.find(
        (el) => el.id === fromRes.id && !el.isDeleted,
      );
      const toEl = working.find((el) => el.id === toRes.id && !el.isDeleted);
      if (!fromEl || !toEl) {
        droppedCount += 1;
        errors.push(
          `Could not find arrow endpoints for "${action.from}" -> "${action.to}".`,
        );
        continue;
      }
      const arrowSkeleton = buildArrowSkeleton(fromEl, toEl, action.label);
      const converted = convertElements([arrowSkeleton]);
      working = [...working, ...converted];
      createdAll.push(...converted);
      appliedCount += 1;
      createdCount += 1;
      mutated = true;
      continue;
    }

    if (action.type === "select_elements") {
      const targetRes = resolveTargets(
        action.target,
        working,
        tempIds,
        selectedIds,
      );
      if (!targetRes.ok) {
        droppedCount += 1;
        errors.push(`Could not find "${action.target}".`);
        continue;
      }
      const selectionMap: Record<string, true> = {};
      for (const id of targetRes.ids) {
        selectionMap[id] = true;
      }
      nextSelectedIds = selectionMap;
      appliedCount += 1;
      continue;
    }

    if (action.type === "update_element") {
      const targetRes = resolveTargets(
        action.target,
        working,
        tempIds,
        selectedIds,
      );
      if (!targetRes.ok) {
        droppedCount += 1;
        errors.push(`Could not find "${action.target}".`);
        continue;
      }
      const targetSet = new Set(targetRes.ids);
      working = working.map((el) => {
        if (targetSet.has(el.id)) {
          return {
            ...el,
            ...(action.color !== undefined
              ? { backgroundColor: action.color }
              : {}),
            ...(action.strokeColor !== undefined
              ? { strokeColor: action.strokeColor }
              : {}),
            ...(action.width !== undefined ? { width: action.width } : {}),
            ...(action.height !== undefined ? { height: action.height } : {}),
            ...(action.label !== undefined && el.type === "text"
              ? { text: action.label, originalText: action.label }
              : {}),
          };
        }
        if (
          action.label !== undefined &&
          el.type === "text" &&
          el.containerId &&
          targetSet.has(el.containerId)
        ) {
          return {
            ...el,
            text: action.label,
            originalText: action.label,
          };
        }
        return el;
      });
      appliedCount += 1;
      mutated = true;
      continue;
    }

    if (action.type === "move_element") {
      const targetRes = resolveTargets(
        action.target,
        working,
        tempIds,
        selectedIds,
      );
      if (!targetRes.ok) {
        droppedCount += 1;
        errors.push(`Could not find "${action.target}".`);
        continue;
      }
      const targetSet = new Set(targetRes.ids);
      const firstTarget = working.find((el) => targetSet.has(el.id));
      if (!firstTarget) {
        droppedCount += 1;
        errors.push(`Could not find "${action.target}".`);
        continue;
      }

      let dx = 0;
      let dy = 0;
      if (action.x !== undefined || action.y !== undefined) {
        dx = (action.x ?? firstTarget.x) - firstTarget.x;
        dy = (action.y ?? firstTarget.y) - firstTarget.y;
      } else if (action.direction) {
        const delta = directionDelta(
          action.direction,
          action.distance ?? DEFAULT_MOVE_DISTANCE,
        );
        dx = delta.dx;
        dy = delta.dy;
      }

      working = working.map((el) => {
        if (
          targetSet.has(el.id) ||
          (el.containerId && targetSet.has(el.containerId))
        ) {
          return {
            ...el,
            x: el.x + dx,
            y: el.y + dy,
          };
        }
        return el;
      });
      appliedCount += 1;
      mutated = true;
      continue;
    }

    if (action.type === "delete_element") {
      const targetRes = resolveTargets(
        action.target,
        working,
        tempIds,
        selectedIds,
      );
      if (!targetRes.ok) {
        droppedCount += 1;
        errors.push(`Could not find "${action.target}".`);
        continue;
      }
      const targetSet = new Set(targetRes.ids);
      working = working.map((el) => {
        const isTarget = targetSet.has(el.id);
        const isBoundLabel = Boolean(
          el.containerId && targetSet.has(el.containerId),
        );
        const isConnectedArrow =
          el.type === "arrow" &&
          ((el.startBinding?.elementId &&
            targetSet.has(el.startBinding.elementId)) ||
            (el.endBinding?.elementId &&
              targetSet.has(el.endBinding.elementId)));
        if (isTarget || isBoundLabel || isConnectedArrow) {
          return { ...el, isDeleted: true };
        }
        return el;
      });
      nextSelectedIds = {};
      appliedCount += 1;
      mutated = true;
      continue;
    }

    if (action.type === "insert_between") {
      const fromRes = resolveTarget(action.from, working, tempIds, selectedIds);
      const toRes = resolveTarget(action.to, working, tempIds, selectedIds);
      if (!fromRes.ok || !toRes.ok) {
        droppedCount += 1;
        errors.push(
          `Could not find elements "${action.from}" and "${action.to}".`,
        );
        continue;
      }
      let fromEl = working.find((el) => el.id === fromRes.id && !el.isDeleted);
      let toEl = working.find((el) => el.id === toRes.id && !el.isDeleted);
      if (!fromEl || !toEl) {
        droppedCount += 1;
        errors.push(
          `Could not find elements "${action.from}" and "${action.to}".`,
        );
        continue;
      }

      // If the gap is too narrow for the inserted shape and arrows, shift `to`
      // (and any bound label / downstream elements) outward so nothing overlaps.
      const fromCx = fromEl.x + fromEl.width / 2;
      const fromCy = fromEl.y + fromEl.height / 2;
      const toCx = toEl.x + toEl.width / 2;
      const toCy = toEl.y + toEl.height / 2;
      const horizontal = Math.abs(toCx - fromCx) >= Math.abs(toCy - fromCy);

      let shiftX = 0;
      let shiftY = 0;
      if (horizontal) {
        const dir = toCx >= fromCx ? 1 : -1;
        const requiredSpan =
          fromEl.width / 2 +
          MIN_INSERT_ARROW_GAP +
          DEFAULT_WIDTH +
          MIN_INSERT_ARROW_GAP +
          toEl.width / 2;
        const actualSpan = Math.abs(toCx - fromCx);
        if (actualSpan < requiredSpan) {
          shiftX = dir * (requiredSpan - actualSpan);
        }
      } else {
        const dir = toCy >= fromCy ? 1 : -1;
        const requiredSpan =
          fromEl.height / 2 +
          MIN_INSERT_ARROW_GAP +
          DEFAULT_HEIGHT +
          MIN_INSERT_ARROW_GAP +
          toEl.height / 2;
        const actualSpan = Math.abs(toCy - fromCy);
        if (actualSpan < requiredSpan) {
          shiftY = dir * (requiredSpan - actualSpan);
        }
      }

      if (shiftX !== 0 || shiftY !== 0) {
        working = working.map((el) => {
          if (el.id === toEl!.id || el.containerId === toEl!.id) {
            return { ...el, x: el.x + shiftX, y: el.y + shiftY };
          }
          return el;
        });
        fromEl = working.find((el) => el.id === fromRes.id && !el.isDeleted);
        toEl = working.find((el) => el.id === toRes.id && !el.isDeleted);
        if (!fromEl || !toEl) {
          droppedCount += 1;
          continue;
        }
      }

      // Soft-delete existing direct arrows between from and to.
      working = working.map((el) => {
        if (el.type !== "arrow" || el.isDeleted) {
          return el;
        }
        const s = el.startBinding?.elementId;
        const e = el.endBinding?.elementId;
        const connectsBoth =
          (s === fromEl.id && e === toEl.id) ||
          (s === toEl.id && e === fromEl.id);
        return connectsBoth ? { ...el, isDeleted: true } : el;
      });

      const newShapeSkeleton = buildMidpointShapeSkeleton(
        action.shape,
        fromEl,
        toEl,
      );
      const shapeElements = convertElements([newShapeSkeleton]);
      const middleEl = findPrimaryCreated(shapeElements);
      if (!middleEl) {
        droppedCount += 1;
        continue;
      }

      tempIds.set(action.shape.id, middleEl.id);
      const firstArrow = convertElements([
        buildArrowSkeleton(fromEl, middleEl),
      ]);
      const secondArrow = convertElements([buildArrowSkeleton(middleEl, toEl)]);

      working = [...working, ...shapeElements, ...firstArrow, ...secondArrow];
      createdAll.push(...shapeElements, ...firstArrow, ...secondArrow);
      appliedCount += 1;
      createdCount += 1;
      mutated = true;
      continue;
    }

    droppedCount += 1;
  }

  if (mutated || nextSelectedIds !== undefined) {
    api.updateScene({
      ...(mutated ? { elements: working } : {}),
      ...(nextSelectedIds !== undefined
        ? { appState: { selectedElementIds: nextSelectedIds } }
        : {}),
      captureUpdate: "IMMEDIATELY",
    });
    if (createdAll.length > 0) {
      api.scrollToContent?.(createdAll, {
        fitToViewport: false,
        animate: true,
      });
    }
  }

  return {
    appliedCount,
    createdCount,
    clarifyQuestion,
    droppedCount,
    errors,
  };
}
