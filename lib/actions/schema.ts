import { z } from "zod";

export const PositionHintSchema = z.enum([
  "center",
  "left",
  "right",
  "top",
  "bottom",
]);

export const AddShapeActionSchema = z.object({
  type: z.literal("add_shape"),
  id: z.string().min(1).max(64),
  shape: z.literal("rectangle"),
  label: z.string().min(1).max(120),
  color: z.string().min(1).max(32).optional(),
  position: PositionHintSchema.optional(),
});

export const ClarifyActionSchema = z.object({
  type: z.literal("clarify"),
  question: z.string().min(1).max(240),
});

export const DiagramActionSchema = z.discriminatedUnion("type", [
  AddShapeActionSchema,
  ClarifyActionSchema,
]);

export type AddShapeAction = z.infer<typeof AddShapeActionSchema>;
export type ClarifyAction = z.infer<typeof ClarifyActionSchema>;
export type DiagramAction = z.infer<typeof DiagramActionSchema>;

export const SnapshotElementSchema = z.object({
  id: z.string().min(1),
  type: z.string().min(1),
  label: z.string().optional(),
  x: z.number(),
  y: z.number(),
  width: z.number(),
  height: z.number(),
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
