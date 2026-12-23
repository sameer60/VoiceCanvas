import { describe, expect, it } from "vitest";
import {
  hasActiveElements,
  loadSceneElements,
  saveSceneElements,
  SCENE_STORAGE_KEY,
  type StorageLike,
  type StoredElementLike,
} from "@/lib/storage";

function createMemoryStorage(): StorageLike {
  const data = new Map<string, string>();
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value);
    },
    removeItem: (key) => {
      data.delete(key);
    },
  };
}

describe("hasActiveElements", () => {
  it("returns false for empty or deleted-only scenes", () => {
    expect(hasActiveElements([])).toBe(false);
    expect(hasActiveElements([{ id: "1", isDeleted: true }])).toBe(false);
  });

  it("returns true when at least one non-deleted element exists", () => {
    expect(
      hasActiveElements([
        { id: "1", isDeleted: true },
        { id: "2", isDeleted: false },
      ]),
    ).toBe(true);
  });
});

describe("saveSceneElements and loadSceneElements", () => {
  it("persists only non-deleted elements and restores them", () => {
    const storage = createMemoryStorage();
    const elements: StoredElementLike[] = [
      { id: "a", isDeleted: false },
      { id: "b", isDeleted: true },
      { id: "c" },
    ];

    expect(saveSceneElements(elements, storage)).toBe(true);
    expect(loadSceneElements(storage)).toEqual([
      { id: "a", isDeleted: false },
      { id: "c" },
    ]);
  });

  it("returns an empty array for corrupted or non-array storage data", () => {
    const storage = createMemoryStorage();
    storage.setItem(SCENE_STORAGE_KEY, "{not valid json");
    expect(loadSceneElements(storage)).toEqual([]);

    storage.setItem(SCENE_STORAGE_KEY, JSON.stringify({ id: "not-array" }));
    expect(loadSceneElements(storage)).toEqual([]);
  });

  it("handles null storage or quota errors without throwing", () => {
    const brokenStorage: StorageLike = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("quota");
      },
      removeItem: () => {},
    };

    expect(saveSceneElements([{ id: "a" }], null)).toBe(false);
    expect(loadSceneElements(null)).toEqual([]);
    expect(saveSceneElements([{ id: "a" }], brokenStorage)).toBe(false);
    expect(loadSceneElements(brokenStorage)).toEqual([]);
  });
});
