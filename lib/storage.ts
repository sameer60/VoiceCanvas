export const SCENE_STORAGE_KEY = "voice-canvas-scene";

export interface StoredElementLike {
  id: string;
  isDeleted?: boolean;
}

export interface StorageLike {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
}

function getDefaultStorage(): StorageLike | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function hasActiveElements(
  elements: readonly StoredElementLike[],
): boolean {
  return elements.some((el) => !el.isDeleted);
}

export function saveSceneElements<T extends StoredElementLike>(
  elements: readonly T[],
  storage: StorageLike | null = getDefaultStorage(),
): boolean {
  if (!storage) {
    return false;
  }

  try {
    const active = elements.filter((el) => !el.isDeleted);
    storage.setItem(SCENE_STORAGE_KEY, JSON.stringify(active));
    return true;
  } catch {
    return false;
  }
}

export function loadSceneElements<T extends StoredElementLike>(
  storage: StorageLike | null = getDefaultStorage(),
): T[] {
  if (!storage) {
    return [];
  }

  try {
    const raw = storage.getItem(SCENE_STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter(
      (item): item is T =>
        typeof item === "object" &&
        item !== null &&
        "id" in item &&
        typeof item.id === "string",
    );
  } catch {
    return [];
  }
}
