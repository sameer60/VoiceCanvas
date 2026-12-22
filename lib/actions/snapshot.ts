import type { CanvasSnapshot, SnapshotElement } from "./schema";

interface SceneElementLike {
  id: string;
  type: string;
  x: number;
  y: number;
  width: number;
  height: number;
  isDeleted?: boolean;
  containerId?: string | null;
  text?: string;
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

    snapshotElements.push({
      id: el.id,
      type: el.type,
      ...(label ? { label } : {}),
      x: Math.round(el.x),
      y: Math.round(el.y),
      width: Math.round(el.width),
      height: Math.round(el.height),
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
