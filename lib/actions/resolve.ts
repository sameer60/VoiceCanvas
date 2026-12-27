import { getCustomData } from "./shapes";

export interface ResolvableElement {
  id: string;
  type: string;
  isDeleted?: boolean;
  containerId?: string | null;
  text?: string;
  customData?: Record<string, unknown>;
}

export type ResolveTargetResult =
  { ok: true; id: string } | { ok: false; reason: "not_found" | "ambiguous" };

function normalizeLabel(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/^(the|a|an)\s+/, "")
    .replace(/\s+/g, " ");
}

function isSelectable(element: ResolvableElement): boolean {
  if (element.type === "text" && element.containerId) {
    return false;
  }
  const meta = getCustomData(element);
  if (meta && meta.voiceCanvasRole !== "anchor") {
    return false;
  }
  return true;
}

function getElementLabel(
  element: ResolvableElement,
  labelsByContainer: Map<string, string>,
  labelsByGroup: Map<string, string>,
): string | null {
  const meta = getCustomData(element);
  if (meta) {
    const groupLabel = labelsByGroup.get(meta.voiceCanvasGroup);
    if (groupLabel) {
      return groupLabel;
    }
  }
  const bound = labelsByContainer.get(element.id);
  if (bound) {
    return bound;
  }
  if (element.type === "text" && typeof element.text === "string") {
    return element.text.trim();
  }
  return null;
}

export type ResolveTargetsResult =
  | { ok: true; ids: string[] }
  | { ok: false; reason: "not_found" | "ambiguous" };

function isSelectionKeyword(normalized: string): boolean {
  return (
    normalized === "selection" ||
    normalized === "selected" ||
    normalized === "selected elements" ||
    normalized === "selected items" ||
    normalized === "them" ||
    normalized === "these" ||
    normalized === "those"
  );
}

function isAllKeyword(normalized: string): boolean {
  return (
    normalized === "all" ||
    normalized === "everything" ||
    normalized === "all elements" ||
    normalized === "all items" ||
    normalized === "all shapes" ||
    normalized === "canvas"
  );
}

export function resolveTargets(
  target: string,
  elements: readonly ResolvableElement[],
  tempIds: ReadonlyMap<string, string>,
  selectedIds: readonly string[],
): ResolveTargetsResult {
  const trimmed = target.trim();
  if (!trimmed) {
    return { ok: false, reason: "not_found" };
  }

  const fromTemp = tempIds.get(trimmed);
  if (fromTemp) {
    return { ok: true, ids: [fromTemp] };
  }

  const active = elements.filter((el) => !el.isDeleted);
  const byId = active.find((el) => el.id === trimmed);
  if (byId) {
    return { ok: true, ids: [byId.id] };
  }

  const normalized = normalizeLabel(trimmed);
  const selectable = active.filter(isSelectable);

  if (isAllKeyword(normalized)) {
    if (selectable.length === 0) {
      return { ok: false, reason: "not_found" };
    }
    return { ok: true, ids: selectable.map((el) => el.id) };
  }

  if (isSelectionKeyword(normalized)) {
    const selected = selectable.filter((el) => selectedIds.includes(el.id));
    if (selected.length === 0) {
      return { ok: false, reason: "not_found" };
    }
    return { ok: true, ids: selected.map((el) => el.id) };
  }

  const single = resolveTarget(target, elements, tempIds, selectedIds);
  if (single.ok) {
    return { ok: true, ids: [single.id] };
  }
  return single;
}

export function resolveTarget(
  target: string,
  elements: readonly ResolvableElement[],
  tempIds: ReadonlyMap<string, string>,
  selectedIds: readonly string[],
): ResolveTargetResult {
  const trimmed = target.trim();
  if (!trimmed) {
    return { ok: false, reason: "not_found" };
  }

  const fromTemp = tempIds.get(trimmed);
  if (fromTemp) {
    return { ok: true, id: fromTemp };
  }

  const active = elements.filter((el) => !el.isDeleted);
  const byId = active.find((el) => el.id === trimmed);
  if (byId) {
    return { ok: true, id: byId.id };
  }

  const normalized = normalizeLabel(trimmed);
  const selectable = active.filter(isSelectable);

  if (normalized === "selection" || normalized === "selected") {
    const selected = selectable.filter((el) => selectedIds.includes(el.id));
    if (selected.length === 1 && selected[0]) {
      return { ok: true, id: selected[0].id };
    }
    return {
      ok: false,
      reason: selected.length > 1 ? "ambiguous" : "not_found",
    };
  }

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

  const exactMatches = selectable.filter((el) => {
    const label = getElementLabel(el, labelsByContainer, labelsByGroup);
    return label !== null && normalizeLabel(label) === normalized;
  });

  if (exactMatches.length === 1 && exactMatches[0]) {
    return { ok: true, id: exactMatches[0].id };
  }
  if (exactMatches.length > 1) {
    return { ok: false, reason: "ambiguous" };
  }

  const partialMatches = selectable.filter((el) => {
    const label = getElementLabel(el, labelsByContainer, labelsByGroup);
    return label !== null && normalizeLabel(label).includes(normalized);
  });

  if (partialMatches.length === 1 && partialMatches[0]) {
    return { ok: true, id: partialMatches[0].id };
  }
  if (partialMatches.length > 1) {
    return { ok: false, reason: "ambiguous" };
  }

  return { ok: false, reason: "not_found" };
}
