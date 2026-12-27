import {
  BROWSER_DOT_OFFSETS,
  BROWSER_DOT_SIZE,
  BROWSER_TITLE_BAR_HEIGHT,
  CLOUD_POINTS,
  COMPOSITE_SHAPE_SET,
  DATABASE_CURVE_DIP,
  DATABASE_DOT_SIZE,
  DATABASE_LID_HEIGHT,
  DEFAULT_DB_DOT_FILL,
  DEFAULT_DB_FILL,
  DEFAULT_HEIGHT,
  DEFAULT_STROKE,
  DEFAULT_WHITE,
  DEFAULT_WIDTH,
  QUEUE_DIVIDER_OFFSETS,
  SERVER_LED_SIZE,
  SHAPE_DIMENSIONS,
} from "./constants";
import type {
  BuildCompositeShapeOptions,
  CompositeElementSkeleton,
  CompositeShapeKind,
  ShapeKind,
  VoiceCanvasCustomData,
  VoiceCanvasRole,
} from "./types";

let groupSeq = 0;

function nextGroupId(kind: CompositeShapeKind): string {
  groupSeq += 1;
  return `vc-${kind}-${Date.now().toString(36)}-${groupSeq}`;
}

export function isCompositeShape(
  shape: ShapeKind,
): shape is CompositeShapeKind {
  return COMPOSITE_SHAPE_SET.has(shape);
}

export function getShapeDimensions(shape: ShapeKind): {
  width: number;
  height: number;
} {
  return (
    SHAPE_DIMENSIONS[shape] ?? {
      width: DEFAULT_WIDTH,
      height: DEFAULT_HEIGHT,
    }
  );
}

export function getCustomData(element: {
  customData?: Record<string, unknown>;
}): VoiceCanvasCustomData | null {
  const raw = element.customData;
  if (!raw || typeof raw !== "object") {
    return null;
  }
  const group = raw.voiceCanvasGroup;
  const role = raw.voiceCanvasRole;
  const kind = raw.voiceCanvasKind;
  if (
    typeof group !== "string" ||
    (role !== "anchor" && role !== "part" && role !== "label") ||
    typeof kind !== "string" ||
    !COMPOSITE_SHAPE_SET.has(kind as ShapeKind)
  ) {
    return null;
  }
  return {
    voiceCanvasGroup: group,
    voiceCanvasRole: role,
    voiceCanvasKind: kind as CompositeShapeKind,
    voiceCanvasFillable: Boolean(raw.voiceCanvasFillable),
  };
}

function buildLabelHost(options: {
  x: number;
  y: number;
  width: number;
  height: number;
  label: string;
  fontSize: number;
  strokeColor: string;
  groupIds: string[];
  customData: VoiceCanvasCustomData;
}): CompositeElementSkeleton {
  return {
    type: "rectangle",
    x: options.x,
    y: options.y,
    width: options.width,
    height: options.height,
    strokeColor: "transparent",
    backgroundColor: "transparent",
    fillStyle: "solid",
    strokeWidth: 0,
    roundness: null,
    groupIds: options.groupIds,
    customData: options.customData,
    label: {
      text: options.label,
      fontSize: options.fontSize,
      strokeColor: options.strokeColor,
    },
  };
}

export function buildCompositeShapeSkeletons(
  options: BuildCompositeShapeOptions,
): CompositeElementSkeleton[] {
  const { kind, x, y, label } = options;
  const stroke = options.strokeColor ?? DEFAULT_STROKE;
  const groupId = options.groupId ?? nextGroupId(kind);
  const groupIds = [groupId];

  const meta = (
    role: VoiceCanvasRole,
    fillable = false,
  ): VoiceCanvasCustomData => ({
    voiceCanvasGroup: groupId,
    voiceCanvasRole: role,
    voiceCanvasKind: kind,
    ...(fillable ? { voiceCanvasFillable: true } : {}),
  });

  if (kind === "browser") {
    const { width, height } = getShapeDimensions("browser");
    const fill = options.color ?? DEFAULT_WHITE;
    const dotY = y + (BROWSER_TITLE_BAR_HEIGHT - BROWSER_DOT_SIZE) / 2;

    return [
      {
        type: "rectangle",
        x,
        y,
        width,
        height,
        strokeColor: stroke,
        backgroundColor: fill,
        fillStyle: "solid",
        strokeWidth: 2,
        roundness: null,
        groupIds,
        customData: meta("anchor", true),
      },
      {
        type: "line",
        x,
        y: y + BROWSER_TITLE_BAR_HEIGHT,
        width,
        height: 0,
        strokeColor: stroke,
        strokeWidth: 2,
        points: [
          [0, 0],
          [width, 0],
        ],
        groupIds,
        customData: meta("part"),
      },
      ...BROWSER_DOT_OFFSETS.map(
        (offset): CompositeElementSkeleton => ({
          type: "ellipse",
          x: x + offset,
          y: dotY,
          width: BROWSER_DOT_SIZE,
          height: BROWSER_DOT_SIZE,
          strokeColor: stroke,
          backgroundColor: DEFAULT_WHITE,
          fillStyle: "solid",
          strokeWidth: 2,
          groupIds,
          customData: meta("part"),
        }),
      ),
      buildLabelHost({
        x: x + 8,
        y: y + BROWSER_TITLE_BAR_HEIGHT,
        width: width - 16,
        height: height - BROWSER_TITLE_BAR_HEIGHT,
        label,
        fontSize: 15,
        strokeColor: stroke,
        groupIds,
        customData: meta("label"),
      }),
    ];
  }

  if (kind === "database") {
    const { width, height } = getShapeDimensions("database");
    const fill = options.color ?? DEFAULT_DB_FILL;
    const bodyTop = y + DATABASE_LID_HEIGHT / 2;
    const bodyHeight = height - DATABASE_LID_HEIGHT;
    const bandHeight = bodyHeight / 3;
    const dotX = x + width / 2 - DATABASE_DOT_SIZE / 2;

    return [
      {
        type: "rectangle",
        x,
        y,
        width,
        height,
        strokeColor: "transparent",
        backgroundColor: "transparent",
        fillStyle: "solid",
        strokeWidth: 0,
        roundness: null,
        groupIds,
        customData: meta("anchor"),
      },
      {
        type: "rectangle",
        x,
        y: bodyTop,
        width,
        height: bodyHeight,
        strokeColor: "transparent",
        backgroundColor: fill,
        fillStyle: "solid",
        strokeWidth: 0,
        roundness: null,
        groupIds,
        customData: meta("part", true),
      },
      {
        type: "ellipse",
        x,
        y: y + height - DATABASE_LID_HEIGHT,
        width,
        height: DATABASE_LID_HEIGHT,
        strokeColor: stroke,
        backgroundColor: fill,
        fillStyle: "solid",
        strokeWidth: 2,
        groupIds,
        customData: meta("part", true),
      },
      {
        type: "line",
        x,
        y: bodyTop,
        width: 0,
        height: bodyHeight,
        strokeColor: stroke,
        strokeWidth: 2,
        points: [
          [0, 0],
          [0, bodyHeight],
        ],
        groupIds,
        customData: meta("part"),
      },
      {
        type: "line",
        x: x + width,
        y: bodyTop,
        width: 0,
        height: bodyHeight,
        strokeColor: stroke,
        strokeWidth: 2,
        points: [
          [0, 0],
          [0, bodyHeight],
        ],
        groupIds,
        customData: meta("part"),
      },
      ...[1, 2].map(
        (band): CompositeElementSkeleton => ({
          type: "line",
          x,
          y: bodyTop + band * bandHeight,
          width,
          height: DATABASE_CURVE_DIP,
          strokeColor: stroke,
          strokeWidth: 2,
          roundness: { type: 2 },
          points: [
            [0, 0],
            [width / 2, DATABASE_CURVE_DIP],
            [width, 0],
          ],
          groupIds,
          customData: meta("part"),
        }),
      ),
      {
        type: "ellipse",
        x,
        y,
        width,
        height: DATABASE_LID_HEIGHT,
        strokeColor: stroke,
        backgroundColor: DEFAULT_WHITE,
        fillStyle: "solid",
        strokeWidth: 2,
        groupIds,
        customData: meta("part"),
      },
      ...[0, 1, 2].map(
        (band): CompositeElementSkeleton => ({
          type: "ellipse",
          x: dotX,
          y:
            bodyTop +
            band * bandHeight +
            bandHeight / 2 -
            DATABASE_DOT_SIZE / 2 +
            2,
          width: DATABASE_DOT_SIZE,
          height: DATABASE_DOT_SIZE,
          strokeColor: stroke,
          backgroundColor: DEFAULT_DB_DOT_FILL,
          fillStyle: "solid",
          strokeWidth: 2,
          groupIds,
          customData: meta("part"),
        }),
      ),
      buildLabelHost({
        x: x - 60,
        y: y + height + 6,
        width: width + 120,
        height: 28,
        label,
        fontSize: 15,
        strokeColor: stroke,
        groupIds,
        customData: meta("label"),
      }),
    ];
  }

  if (kind === "server") {
    const { width, height } = getShapeDimensions("server");
    const fill = options.color ?? DEFAULT_WHITE;
    const slotHeight = height / 3;

    return [
      {
        type: "rectangle",
        x,
        y,
        width,
        height,
        strokeColor: stroke,
        backgroundColor: fill,
        fillStyle: "solid",
        strokeWidth: 2,
        roundness: { type: 3 },
        groupIds,
        customData: meta("anchor", true),
      },
      ...[1, 2].map(
        (slot): CompositeElementSkeleton => ({
          type: "line",
          x,
          y: y + slot * slotHeight,
          width,
          height: 0,
          strokeColor: stroke,
          strokeWidth: 2,
          points: [
            [0, 0],
            [width, 0],
          ],
          groupIds,
          customData: meta("part"),
        }),
      ),
      ...[0, 1, 2].map(
        (slot): CompositeElementSkeleton => ({
          type: "ellipse",
          x: x + width - 22,
          y: y + slot * slotHeight + (slotHeight - SERVER_LED_SIZE) / 2,
          width: SERVER_LED_SIZE,
          height: SERVER_LED_SIZE,
          strokeColor: stroke,
          backgroundColor: DEFAULT_DB_DOT_FILL,
          fillStyle: "solid",
          strokeWidth: 1,
          groupIds,
          customData: meta("part"),
        }),
      ),
      buildLabelHost({
        x: x - 30,
        y: y + height + 6,
        width: width + 60,
        height: 28,
        label,
        fontSize: 15,
        strokeColor: stroke,
        groupIds,
        customData: meta("label"),
      }),
    ];
  }

  if (kind === "cloud") {
    const { width, height } = getShapeDimensions("cloud");
    const fill = options.color ?? DEFAULT_WHITE;
    const minX = Math.min(...CLOUD_POINTS.map(([px]) => px));
    const minY = Math.min(...CLOUD_POINTS.map(([, py]) => py));
    const maxX = Math.max(...CLOUD_POINTS.map(([px]) => px));
    const maxY = Math.max(...CLOUD_POINTS.map(([, py]) => py));

    return [
      {
        type: "rectangle",
        x,
        y,
        width,
        height,
        strokeColor: "transparent",
        backgroundColor: "transparent",
        fillStyle: "solid",
        strokeWidth: 0,
        roundness: null,
        groupIds,
        customData: meta("anchor"),
      },
      {
        type: "line",
        x: x + minX,
        y: y + minY,
        width: maxX - minX,
        height: maxY - minY,
        strokeColor: stroke,
        backgroundColor: fill,
        fillStyle: "solid",
        strokeWidth: 2,
        roundness: { type: 2 },
        points: CLOUD_POINTS.map(([px, py]) => [px - minX, py - minY]),
        groupIds,
        customData: meta("part", true),
      },
      buildLabelHost({
        x: x + 12,
        y: y + 36,
        width: width - 24,
        height: 56,
        label,
        fontSize: 14,
        strokeColor: stroke,
        groupIds,
        customData: meta("label"),
      }),
    ];
  }

  const { width, height } = getShapeDimensions("queue");
  const fill = options.color ?? DEFAULT_WHITE;

  return [
    {
      type: "rectangle",
      x,
      y,
      width,
      height,
      strokeColor: stroke,
      backgroundColor: fill,
      fillStyle: "solid",
      strokeWidth: 2,
      roundness: { type: 3 },
      groupIds,
      customData: meta("anchor", true),
    },
    ...QUEUE_DIVIDER_OFFSETS.map(
      (offset): CompositeElementSkeleton => ({
        type: "line",
        x: x + offset,
        y: y + 10,
        width: 0,
        height: height - 20,
        strokeColor: stroke,
        strokeWidth: 2,
        points: [
          [0, 0],
          [0, height - 20],
        ],
        groupIds,
        customData: meta("part"),
      }),
    ),
    buildLabelHost({
      x: x - 30,
      y: y + height + 6,
      width: width + 60,
      height: 28,
      label,
      fontSize: 15,
      strokeColor: stroke,
      groupIds,
      customData: meta("label"),
    }),
  ];
}
