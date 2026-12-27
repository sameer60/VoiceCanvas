import type { ShapeKind } from "./schema";

export type CompositeShapeKind =
  | "browser"
  | "database"
  | "server"
  | "cloud"
  | "queue";

export type VoiceCanvasRole = "anchor" | "part" | "label";

export interface VoiceCanvasCustomData {
  voiceCanvasGroup: string;
  voiceCanvasRole: VoiceCanvasRole;
  voiceCanvasKind: CompositeShapeKind;
  voiceCanvasFillable?: boolean;
}

export type CompositeElementSkeleton =
  | {
      type: "rectangle" | "ellipse" | "diamond";
      x: number;
      y: number;
      width: number;
      height: number;
      strokeColor: string;
      backgroundColor: string;
      fillStyle: "solid";
      strokeWidth: number;
      roundness?: { type: 3 } | null;
      groupIds: string[];
      customData: VoiceCanvasCustomData;
      label?: { text: string; fontSize: number; strokeColor?: string };
    }
  | {
      type: "line";
      x: number;
      y: number;
      width: number;
      height: number;
      strokeColor: string;
      backgroundColor?: string;
      fillStyle?: "solid";
      strokeWidth: number;
      roundness?: { type: 2 } | null;
      points: [number, number][];
      groupIds: string[];
      customData: VoiceCanvasCustomData;
    }
  | {
      type: "text";
      x: number;
      y: number;
      text: string;
      fontSize: number;
      strokeColor: string;
      textAlign: "left" | "center" | "right";
      groupIds: string[];
      customData: VoiceCanvasCustomData;
    };

const DEFAULT_STROKE = "#1C1917";
const DEFAULT_WHITE = "#FFFFFF";
const DEFAULT_DB_FILL = "#CBD5E1";
const DEFAULT_DB_DOT_FILL = "#94A3B8";

const COMPOSITE_SHAPE_SET = new Set<ShapeKind>([
  "browser",
  "database",
  "server",
  "cloud",
  "queue",
]);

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
  switch (shape) {
    case "browser":
      return { width: 200, height: 140 };
    case "database":
      return { width: 110, height: 120 };
    case "server":
      return { width: 180, height: 104 };
    case "cloud":
      return { width: 220, height: 112 };
    case "queue":
      return { width: 190, height: 76 };
    default:
      return { width: 180, height: 80 };
  }
}

export function getCustomData(
  element: { customData?: Record<string, unknown> },
): VoiceCanvasCustomData | null {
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

export interface BuildCompositeShapeOptions {
  kind: CompositeShapeKind;
  x: number;
  y: number;
  label: string;
  color?: string;
  strokeColor?: string;
  groupId?: string;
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
    const barHeight = 28;
    const dotSize = 11;
    const dotY = y + (barHeight - dotSize) / 2;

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
        y: y + barHeight,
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
      ...[12, 28, 44].map(
        (offset): CompositeElementSkeleton => ({
          type: "ellipse",
          x: x + offset,
          y: dotY,
          width: dotSize,
          height: dotSize,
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
        y: y + barHeight,
        width: width - 16,
        height: height - barHeight,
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
    const lidHeight = 24;
    const bodyTop = y + lidHeight / 2;
    const bodyHeight = height - lidHeight;
    const bandHeight = bodyHeight / 3;
    const dotSize = 14;
    const dotX = x + width / 2 - dotSize / 2;
    const curveDip = 8;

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
        y: y + height - lidHeight,
        width,
        height: lidHeight,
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
          height: curveDip,
          strokeColor: stroke,
          strokeWidth: 2,
          roundness: { type: 2 },
          points: [
            [0, 0],
            [width / 2, curveDip],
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
        height: lidHeight,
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
          y: bodyTop + band * bandHeight + bandHeight / 2 - dotSize / 2 + 2,
          width: dotSize,
          height: dotSize,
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
    const ledSize = 8;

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
          y: y + slot * slotHeight + (slotHeight - ledSize) / 2,
          width: ledSize,
          height: ledSize,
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
    const cloudPoints: [number, number][] = [
      [40, 100],
      [10, 88],
      [8, 56],
      [36, 38],
      [62, 12],
      [110, 8],
      [158, 14],
      [184, 38],
      [212, 56],
      [210, 88],
      [180, 100],
      [40, 100],
    ];
    const minX = Math.min(...cloudPoints.map(([px]) => px));
    const minY = Math.min(...cloudPoints.map(([, py]) => py));
    const maxX = Math.max(...cloudPoints.map(([px]) => px));
    const maxY = Math.max(...cloudPoints.map(([, py]) => py));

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
        points: cloudPoints.map(([px, py]) => [px - minX, py - minY]),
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

  // queue
  const { width, height } = getShapeDimensions("queue");
  const fill = options.color ?? DEFAULT_WHITE;
  const dividerOffsets = [48, 95, 142];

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
    ...dividerOffsets.map(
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
