import type { ShapeKind } from "./types";

export const DEFAULT_WIDTH = 180;
export const DEFAULT_HEIGHT = 80;
export const DEFAULT_MOVE_DISTANCE = 120;
export const DEFAULT_HORIZONTAL_STEP = 300;
export const DEFAULT_VERTICAL_STEP = 180;
export const MIN_INSERT_ARROW_GAP = 80;
export const OFFSET_STEP = 28;

export const DEFAULT_STROKE = "#1C1917";
export const DEFAULT_FILL = "#FFFFFF";
export const DEFAULT_WHITE = "#FFFFFF";
export const DEFAULT_DB_FILL = "#CBD5E1";
export const DEFAULT_DB_DOT_FILL = "#94A3B8";

export const COMPOSITE_SHAPE_SET = new Set<ShapeKind>([
  "browser",
  "database",
  "server",
  "cloud",
  "queue",
]);

export const SHAPE_DIMENSIONS: Partial<
  Record<ShapeKind, { width: number; height: number }>
> = {
  browser: { width: 200, height: 140 },
  database: { width: 110, height: 120 },
  server: { width: 180, height: 104 },
  cloud: { width: 220, height: 112 },
  queue: { width: 190, height: 76 },
};

export const BROWSER_TITLE_BAR_HEIGHT = 28;
export const BROWSER_DOT_SIZE = 11;
export const BROWSER_DOT_OFFSETS: readonly number[] = [12, 28, 44];

export const DATABASE_LID_HEIGHT = 24;
export const DATABASE_DOT_SIZE = 14;
export const DATABASE_CURVE_DIP = 8;

export const SERVER_LED_SIZE = 8;

export const CLOUD_POINTS: readonly [number, number][] = [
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

export const QUEUE_DIVIDER_OFFSETS: readonly number[] = [48, 95, 142];
