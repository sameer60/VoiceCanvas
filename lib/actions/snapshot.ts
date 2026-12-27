import type { CanvasSnapshot, SnapshotElement } from "./schema";
import { getCustomData } from "./shapes";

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
  customData?: Record<string, unknown>;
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
  const labelsByGroup = new Map<string, string>();

  for (const el of active) {
    if (el.type === "text" && el.containerId && typeof el.text === "string") {
      labelsByContainer.set(el.containerId, el.text.trim());
    }
    const meta = getCustomData(el);
    if (
      meta?.voiceCanvasRole === "label" &&
      el.type === "text" &&
      typeof el.text === "string"
    ) {
      labelsByGroup.set(meta.voiceCanvasGroup, el.text.trim());
    }
  }

  for (const el of active) {
    const meta = getCustomData(el);
    if (meta?.voiceCanvasRole === "label" && el.type !== "text") {
      const bound = labelsByContainer.get(el.id);
      if (bound) {
        labelsByGroup.set(meta.voiceCanvasGroup, bound);
      }
    }
  }

  const snapshotElements: SnapshotElement[] = [];

  for (const el of active) {
    if (el.type === "text" && el.containerId) {
      continue;
    }

    const meta = getCustomData(el);
    if (meta && meta.voiceCanvasRole !== "anchor") {
      continue;
    }

    const boundLabel =
      (meta ? labelsByGroup.get(meta.voiceCanvasGroup) : undefined) ??
      labelsByContainer.get(el.id);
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
      type: meta ? meta.voiceCanvasKind : el.type,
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
