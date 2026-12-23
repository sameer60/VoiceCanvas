export interface ResolvableElement {
  id: string;
  type: string;
  isDeleted?: boolean;
  containerId?: string | null;
  text?: string;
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

function getElementLabel(
  element: ResolvableElement,
  labelsByContainer: Map<string, string>,
): string | null {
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
  const selectable = active.filter(
    (el) => !(el.type === "text" && el.containerId),
  );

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
  const selectable = active.filter(
    (el) => !(el.type === "text" && el.containerId),
  );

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
  for (const el of active) {
    if (el.type === "text" && el.containerId && typeof el.text === "string") {
      labelsByContainer.set(el.containerId, el.text.trim());
    }
  }

  const exactMatches = selectable.filter((el) => {
    const label = getElementLabel(el, labelsByContainer);
    return label !== null && normalizeLabel(label) === normalized;
  });

  if (exactMatches.length === 1 && exactMatches[0]) {
    return { ok: true, id: exactMatches[0].id };
  }
  if (exactMatches.length > 1) {
    return { ok: false, reason: "ambiguous" };
  }

  const partialMatches = selectable.filter((el) => {
    const label = getElementLabel(el, labelsByContainer);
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
