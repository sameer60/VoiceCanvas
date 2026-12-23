import { describe, expect, it } from "vitest";
import { layoutNewElements } from "@/lib/layout";

describe("layoutNewElements", () => {
  it("lays out a chain left-to-right on one horizontal row with gaps", () => {
    const positions = layoutNewElements(
      [
        { id: "client", width: 180, height: 80 },
        { id: "api", width: 180, height: 80 },
        { id: "cache", width: 180, height: 80 },
        { id: "db", width: 180, height: 80 },
      ],
      [
        { from: "client", to: "api" },
        { from: "api", to: "cache" },
        { from: "cache", to: "db" },
      ],
      { center: { x: 500, y: 400 } },
    );

    const client = positions.get("client")!;
    const api = positions.get("api")!;
    const cache = positions.get("cache")!;
    const db = positions.get("db")!;

    expect(api.x).toBeGreaterThanOrEqual(client.x + 180);
    expect(cache.x).toBeGreaterThanOrEqual(api.x + 180);
    expect(db.x).toBeGreaterThanOrEqual(cache.x + 180);
    expect(client.y).toBe(api.y);
    expect(api.y).toBe(cache.y);
    expect(cache.y).toBe(db.y);
  });

  it("stacks fan-out / fan-in branches in the middle column without overlap", () => {
    const positions = layoutNewElements(
      [
        { id: "lb", width: 180, height: 80 },
        { id: "api1", width: 180, height: 80 },
        { id: "api2", width: 180, height: 80 },
        { id: "db", width: 180, height: 80 },
      ],
      [
        { from: "lb", to: "api1" },
        { from: "lb", to: "api2" },
        { from: "api1", to: "db" },
        { from: "api2", to: "db" },
      ],
      { center: { x: 500, y: 400 } },
    );

    const lb = positions.get("lb")!;
    const api1 = positions.get("api1")!;
    const api2 = positions.get("api2")!;
    const db = positions.get("db")!;

    expect(api1.x).toBe(api2.x);
    expect(api1.x).toBeGreaterThanOrEqual(lb.x + 180);
    expect(db.x).toBeGreaterThanOrEqual(api1.x + 180);
    expect(api2.y).toBeGreaterThanOrEqual(api1.y + 80);
  });

  it("handles cycles without hanging and avoids overlapping nodes", () => {
    const positions = layoutNewElements(
      [
        { id: "a", width: 180, height: 80 },
        { id: "b", width: 180, height: 80 },
      ],
      [
        { from: "a", to: "b" },
        { from: "b", to: "a" },
      ],
      { center: { x: 500, y: 400 } },
    );

    const a = positions.get("a")!;
    const b = positions.get("b")!;
    expect(b.x).toBeGreaterThanOrEqual(a.x + 180);
  });

  it("places a new diagram below existing elements on a non-empty canvas", () => {
    const positions = layoutNewElements(
      [
        { id: "a", width: 180, height: 80 },
        { id: "b", width: 180, height: 80 },
      ],
      [{ from: "a", to: "b" }],
      {
        center: { x: 500, y: 300 },
        existingBounds: [{ x: 100, y: 200, width: 180, height: 80 }],
      },
    );

    const a = positions.get("a")!;
    expect(a.y).toBeGreaterThanOrEqual(200 + 80 + 100);
  });
});
