import type { z } from "zod";
import type {
  AddArrowActionSchema,
  AddShapeActionSchema,
  CanvasSnapshotSchema,
  ClarifyActionSchema,
  CommandRequestSchema,
  CommandResponseSchema,
  DeleteElementActionSchema,
  DiagramActionSchema,
  DirectionSchema,
  InsertBetweenActionSchema,
  InsertBetweenShapeSpecSchema,
  MoveElementActionSchema,
  PositionHintSchema,
  SelectElementsActionSchema,
  SetThemeActionSchema,
  ShapeKindSchema,
  SnapshotElementSchema,
  UpdateElementActionSchema,
} from "./schema";

export type ShapeKind = z.infer<typeof ShapeKindSchema>;
export type PositionHint = z.infer<typeof PositionHintSchema>;
export type Direction = z.infer<typeof DirectionSchema>;
export type AddShapeAction = z.infer<typeof AddShapeActionSchema>;
export type AddArrowAction = z.infer<typeof AddArrowActionSchema>;
export type UpdateElementAction = z.infer<typeof UpdateElementActionSchema>;
export type MoveElementAction = z.infer<typeof MoveElementActionSchema>;
export type DeleteElementAction = z.infer<typeof DeleteElementActionSchema>;
export type SelectElementsAction = z.infer<typeof SelectElementsActionSchema>;
export type InsertBetweenShapeSpec = z.infer<
  typeof InsertBetweenShapeSpecSchema
>;
export type InsertBetweenAction = z.infer<typeof InsertBetweenActionSchema>;
export type ClarifyAction = z.infer<typeof ClarifyActionSchema>;
export type SetThemeAction = z.infer<typeof SetThemeActionSchema>;
export type DiagramAction = z.infer<typeof DiagramActionSchema>;
export type SnapshotElement = z.infer<typeof SnapshotElementSchema>;
export type CanvasSnapshot = z.infer<typeof CanvasSnapshotSchema>;
export type CommandRequest = z.infer<typeof CommandRequestSchema>;
export type CommandResponse = z.infer<typeof CommandResponseSchema>;

export interface ParsedActionsResult {
  actions: DiagramAction[];
  droppedCount: number;
  errors: string[];
}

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

export interface BuildCompositeShapeOptions {
  kind: CompositeShapeKind;
  x: number;
  y: number;
  label: string;
  color?: string;
  strokeColor?: string;
  groupId?: string;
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
  groupIds?: readonly string[];
  customData?: Record<string, unknown>;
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
    }
  | CompositeElementSkeleton;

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
  nextTheme?: "light" | "dark" | "toggle";
}
