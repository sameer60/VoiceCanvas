import { z } from "zod";

export const ShapeKindSchema = z.enum([
  "rectangle",
  "ellipse",
  "diamond",
  "text",
  "browser",
  "database",
  "server",
  "cloud",
  "queue",
]);

export const PositionHintSchema = z.enum([
  "center",
  "left",
  "right",
  "top",
  "bottom",
]);

export const DirectionSchema = z.enum(["left", "right", "up", "down"]);

export const TargetSchema = z.string().trim().min(1).max(120);

export const AddShapeActionSchema = z.object({
  type: z.literal("add_shape"),
  id: z.string().min(1).max(64),
  shape: ShapeKindSchema,
  label: z.string().min(1).max(120),
  color: z.string().min(1).max(32).optional(),
  strokeColor: z.string().min(1).max(32).optional(),
  position: PositionHintSchema.optional(),
});

export const AddArrowActionSchema = z.object({
  type: z.literal("add_arrow"),
  from: TargetSchema,
  to: TargetSchema,
  label: z.string().min(1).max(120).optional(),
});

export const UpdateElementActionSchema = z.object({
  type: z.literal("update_element"),
  target: TargetSchema,
  label: z.string().min(1).max(120).optional(),
  color: z.string().min(1).max(32).optional(),
  strokeColor: z.string().min(1).max(32).optional(),
  width: z.number().positive().max(2000).optional(),
  height: z.number().positive().max(2000).optional(),
});

export const MoveElementActionSchema = z.object({
  type: z.literal("move_element"),
  target: TargetSchema,
  direction: DirectionSchema.optional(),
  distance: z.number().positive().max(2000).optional(),
  x: z.number().min(-10000).max(10000).optional(),
  y: z.number().min(-10000).max(10000).optional(),
});

export const DeleteElementActionSchema = z.object({
  type: z.literal("delete_element"),
  target: TargetSchema,
});

export const SelectElementsActionSchema = z.object({
  type: z.literal("select_elements"),
  target: TargetSchema,
});

export const InsertBetweenShapeSpecSchema = z.object({
  id: z.string().min(1).max(64),
  shape: ShapeKindSchema.exclude(["text"]).default("rectangle"),
  label: z.string().min(1).max(120),
  color: z.string().min(1).max(32).optional(),
  strokeColor: z.string().min(1).max(32).optional(),
});

export const InsertBetweenActionSchema = z.object({
  type: z.literal("insert_between"),
  from: TargetSchema,
  to: TargetSchema,
  shape: InsertBetweenShapeSpecSchema,
});

export const ClarifyActionSchema = z.object({
  type: z.literal("clarify"),
  question: z.string().min(1).max(240),
});

export const DiagramActionSchema = z.discriminatedUnion("type", [
  AddShapeActionSchema,
  AddArrowActionSchema,
  UpdateElementActionSchema,
  MoveElementActionSchema,
  DeleteElementActionSchema,
  SelectElementsActionSchema,
  InsertBetweenActionSchema,
  ClarifyActionSchema,
]);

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
export type DiagramAction = z.infer<typeof DiagramActionSchema>;

export const SnapshotElementSchema = z.object({
  id: z.string().min(1),
  type: z.string().min(1),
  label: z.string().optional(),
  color: z.string().optional(),
  x: z.number(),
  y: z.number(),
  width: z.number(),
  height: z.number(),
  startId: z.string().optional(),
  endId: z.string().optional(),
});

export const CanvasSnapshotSchema = z.object({
  elements: z.array(SnapshotElementSchema),
  selectedIds: z.array(z.string()),
});

export type SnapshotElement = z.infer<typeof SnapshotElementSchema>;
export type CanvasSnapshot = z.infer<typeof CanvasSnapshotSchema>;

export const CommandRequestSchema = z.object({
  command: z.string().trim().min(1).max(500),
  snapshot: CanvasSnapshotSchema,
});

export type CommandRequest = z.infer<typeof CommandRequestSchema>;

export const CommandResponseSchema = z.object({
  actions: z.array(DiagramActionSchema),
  droppedCount: z.number().int().nonnegative().default(0),
});

export type CommandResponse = z.infer<typeof CommandResponseSchema>;

export interface ParsedActionsResult {
  actions: DiagramAction[];
  droppedCount: number;
  errors: string[];
}

export function parseActionsFromUnknown(raw: unknown): ParsedActionsResult {
  const container =
    typeof raw === "object" && raw !== null && "actions" in raw
      ? (raw as { actions: unknown }).actions
      : raw;

  if (!Array.isArray(container)) {
    return {
      actions: [],
      droppedCount: 1,
      errors: ["Expected an actions array from the model."],
    };
  }

  const actions: DiagramAction[] = [];
  const errors: string[] = [];
  let droppedCount = 0;

  for (let i = 0; i < container.length; i += 1) {
    const result = DiagramActionSchema.safeParse(container[i]);
    if (result.success) {
      actions.push(result.data);
    } else {
      droppedCount += 1;
      errors.push(
        `Action ${i}: ${result.error.issues[0]?.message ?? "invalid"}`,
      );
    }
  }

  return { actions, droppedCount, errors };
}
