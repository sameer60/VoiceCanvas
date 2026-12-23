import type { CanvasSnapshot, SnapshotElement } from "./schema";

interface ArrowBindingLike {
  elementId?: string;
}

interface SceneElementLike {
  id: string;
  type: string;
  x: number;
  y: number;
  width: number;
  height: number;
  backgroundColor?: string;
  isDeleted?: boolean;
  containerId?: string | null;
  text?: string;
  startBinding?: ArrowBindingLike | null;
  endBinding?: ArrowBindingLike | null;
}

interface AppStateLike {
  selectedElementIds?: Readonly<Record<string, boolean | undefined>>;
}

export function buildCanvasSnapshot(
  elements: readonly SceneElementLike[],
  appState?: AppStateLike,
): CanvasSnapshot {
  const active = elements.filter((el) => !el.isDeleted);
  const labelsByContainer = new Map<string, string>();

  for (const el of active) {
    if (el.type === "text" && el.containerId && typeof el.text === "string") {
      labelsByContainer.set(el.containerId, el.text.trim());
    }
  }

  const snapshotElements: SnapshotElement[] = [];

  for (const el of active) {
    if (el.type === "text" && el.containerId) {
      continue;
    }

    const boundLabel = labelsByContainer.get(el.id);
    const label =
      boundLabel ?? (el.type === "text" ? el.text?.trim() : undefined);

    const startId = el.startBinding?.elementId;
    const endId = el.endBinding?.elementId;
    const color =
      el.backgroundColor && el.backgroundColor !== "transparent"
        ? el.backgroundColor
        : undefined;

    snapshotElements.push({
      id: el.id,
      type: el.type,
      ...(label ? { label } : {}),
      ...(color ? { color } : {}),
      x: Math.round(el.x),
      y: Math.round(el.y),
      width: Math.round(el.width),
      height: Math.round(el.height),
      ...(startId ? { startId } : {}),
      ...(endId ? { endId } : {}),
    });
  }

  const selectedIds = Object.entries(appState?.selectedElementIds ?? {})
    .filter(([, selected]) => Boolean(selected))
    .map(([id]) => id);

  return {
    elements: snapshotElements,
    selectedIds,
  };
}
