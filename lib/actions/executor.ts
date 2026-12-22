import type { AddShapeAction, DiagramAction } from "./schema";

const DEFAULT_WIDTH = 180;
const DEFAULT_HEIGHT = 80;
const DEFAULT_STROKE = "#1C1917";
const DEFAULT_FILL = "#FFFFFF";
const OFFSET_STEP = 28;

export interface ExcalidrawElementSkeletonLike {
  type: "rectangle";
  x: number;
  y: number;
  width: number;
  height: number;
  strokeColor: string;
  backgroundColor: string;
  fillStyle: "solid";
  roundness: { type: 3 };
  label: {
    text: string;
    fontSize: number;
  };
}

export interface ExcalidrawSceneElementLike {
  id: string;
  isDeleted?: boolean;
}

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
  };
  updateScene: (sceneData: { elements: readonly TElement[] }) => void;
  scrollToContent?: (
    target?: readonly TElement[],
    opts?: { fitToViewport?: boolean; animate?: boolean },
  ) => void;
}

export interface ExecutionResult {
  createdCount: number;
  clarifyQuestion: string | null;
  droppedCount: number;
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
  action: AddShapeAction,
  center: { x: number; y: number },
  existingCount: number,
): { x: number; y: number } {
  const baseX = center.x - DEFAULT_WIDTH / 2;
  const baseY = center.y - DEFAULT_HEIGHT / 2;

  switch (action.position) {
    case "left":
      return { x: baseX - 240, y: baseY };
    case "right":
      return { x: baseX + 240, y: baseY };
    case "top":
      return { x: baseX, y: baseY - 140 };
    case "bottom":
      return { x: baseX, y: baseY + 140 };
    case "center":
    default: {
      const offset = (existingCount % 5) * OFFSET_STEP;
      return { x: baseX + offset, y: baseY + offset };
    }
  }
}

export function buildRectangleSkeleton(
  action: AddShapeAction,
  center: { x: number; y: number },
  existingCount: number,
): ExcalidrawElementSkeletonLike {
  const { x, y } = getShapePosition(action, center, existingCount);

  return {
    type: "rectangle",
    x,
    y,
    width: DEFAULT_WIDTH,
    height: DEFAULT_HEIGHT,
    strokeColor: DEFAULT_STROKE,
    backgroundColor: action.color ?? DEFAULT_FILL,
    fillStyle: "solid",
    roundness: { type: 3 },
    label: {
      text: action.label,
      fontSize: 16,
    },
  };
}

export function executeActions<TElement extends ExcalidrawSceneElementLike>(
  api: ExcalidrawApiLike<TElement>,
  actions: readonly DiagramAction[],
  convertElements: (
    skeletons: ExcalidrawElementSkeletonLike[],
  ) => readonly TElement[],
): ExecutionResult {
  const existing = api.getSceneElements();
  const activeCount = existing.filter((el) => !el.isDeleted).length;
  const center = getViewportCenter(api.getAppState());

  const skeletons: ExcalidrawElementSkeletonLike[] = [];
  let clarifyQuestion: string | null = null;
  let droppedCount = 0;

  for (const action of actions) {
    if (action.type === "clarify") {
      clarifyQuestion = action.question;
      continue;
    }

    if (action.type === "add_shape" && action.shape === "rectangle") {
      skeletons.push(
        buildRectangleSkeleton(action, center, activeCount + skeletons.length),
      );
      continue;
    }

    droppedCount += 1;
  }

  if (skeletons.length > 0) {
    const newElements = convertElements(skeletons);
    api.updateScene({
      elements: [...existing, ...newElements],
    });
    api.scrollToContent?.(newElements, {
      fitToViewport: false,
      animate: true,
    });
  }

  return {
    createdCount: skeletons.length,
    clarifyQuestion,
    droppedCount,
  };
}
