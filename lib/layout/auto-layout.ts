export interface LayoutNodeInput {
  id: string;
  width: number;
  height: number;
}

export interface LayoutEdgeInput {
  from: string;
  to: string;
}

export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface LayoutPosition {
  x: number;
  y: number;
}

export interface LayoutOptions {
  layerGap?: number;
  nodeGap?: number;
  groupGap?: number;
  center: { x: number; y: number };
  existingBounds?: readonly BoundingBox[];
}

const DEFAULT_LAYER_GAP = 110;
const DEFAULT_NODE_GAP = 60;
const DEFAULT_GROUP_GAP = 100;

function assignLayers(
  nodes: readonly LayoutNodeInput[],
  edges: readonly LayoutEdgeInput[],
): Map<string, number> {
  const nodeIds = new Set(nodes.map((node) => node.id));
  const outgoing = new Map<string, string[]>();
  const indegree = new Map<string, number>();

  for (const node of nodes) {
    outgoing.set(node.id, []);
    indegree.set(node.id, 0);
  }

  for (const edge of edges) {
    if (!nodeIds.has(edge.from) || !nodeIds.has(edge.to)) {
      continue;
    }
    if (edge.from === edge.to) {
      continue;
    }
    outgoing.get(edge.from)?.push(edge.to);
    indegree.set(edge.to, (indegree.get(edge.to) ?? 0) + 1);
  }

  const layerById = new Map<string, number>();
  const queue: string[] = [];

  for (const node of nodes) {
    if ((indegree.get(node.id) ?? 0) === 0) {
      layerById.set(node.id, 0);
      queue.push(node.id);
    }
  }

  // Fallback for pure cycles: seed the first node at layer 0.
  if (queue.length === 0 && nodes[0]) {
    layerById.set(nodes[0].id, 0);
    queue.push(nodes[0].id);
  }

  const maxVisits = Math.max(nodes.length * nodes.length, 1);
  let visits = 0;

  while (queue.length > 0 && visits < maxVisits) {
    const currentId = queue.shift()!;
    visits += 1;
    const currentLayer = layerById.get(currentId) ?? 0;

    for (const nextId of outgoing.get(currentId) ?? []) {
      const candidateLayer = currentLayer + 1;
      const existingLayer = layerById.get(nextId);

      // Longest-path relaxation keeps branches aligned cleanly, capped to stop cycles.
      if (
        (existingLayer === undefined || candidateLayer > existingLayer) &&
        candidateLayer < nodes.length
      ) {
        layerById.set(nextId, candidateLayer);
        queue.push(nextId);
      }
    }
  }

  let fallbackLayer = 0;
  for (const value of layerById.values()) {
    fallbackLayer = Math.max(fallbackLayer, value);
  }

  for (const node of nodes) {
    if (!layerById.has(node.id)) {
      layerById.set(node.id, 0);
    }
  }

  // Keep disconnected nodes in the first column only when nothing else exists;
  // otherwise they naturally sit cleanly stacked in column 0 without overlapping.
  if (layerById.size === 0 && nodes[0]) {
    layerById.set(nodes[0].id, fallbackLayer);
  }

  return layerById;
}

export function layoutNewElements(
  nodes: readonly LayoutNodeInput[],
  edges: readonly LayoutEdgeInput[],
  options: LayoutOptions,
): Map<string, LayoutPosition> {
  const positions = new Map<string, LayoutPosition>();
  if (nodes.length === 0) {
    return positions;
  }

  const layerGap = options.layerGap ?? DEFAULT_LAYER_GAP;
  const nodeGap = options.nodeGap ?? DEFAULT_NODE_GAP;
  const groupGap = options.groupGap ?? DEFAULT_GROUP_GAP;

  const layerById = assignLayers(nodes, edges);
  const columns = new Map<number, LayoutNodeInput[]>();

  for (const node of nodes) {
    const layer = layerById.get(node.id) ?? 0;
    const list = columns.get(layer) ?? [];
    list.push(node);
    columns.set(layer, list);
  }

  const sortedLayers = Array.from(columns.keys()).sort((a, b) => a - b);

  // Measure total diagram dimensions to center or offset cleanly.
  const colWidths = sortedLayers.map((layer) => {
    const items = columns.get(layer) ?? [];
    return items.reduce((max, item) => Math.max(max, item.width), 0);
  });

  const colHeights = sortedLayers.map((layer) => {
    const items = columns.get(layer) ?? [];
    const sumHeights = items.reduce((sum, item) => sum + item.height, 0);
    return sumHeights + Math.max(items.length - 1, 0) * nodeGap;
  });

  const totalWidth =
    colWidths.reduce((sum, w) => sum + w, 0) +
    Math.max(sortedLayers.length - 1, 0) * layerGap;
  const maxHeight = colHeights.reduce((max, h) => Math.max(max, h), 0);

  const originX = options.center.x - totalWidth / 2;
  let originY = options.center.y - maxHeight / 2;

  if (options.existingBounds && options.existingBounds.length > 0) {
    const lowestBottom = options.existingBounds.reduce(
      (max, box) => Math.max(max, box.y + box.height),
      -Infinity,
    );
    if (Number.isFinite(lowestBottom)) {
      originY = lowestBottom + groupGap;
    }
  }

  let cursorX = originX;
  for (let i = 0; i < sortedLayers.length; i += 1) {
    const layer = sortedLayers[i]!;
    const items = columns.get(layer) ?? [];
    const colWidth = colWidths[i] ?? 0;
    const colHeight = colHeights[i] ?? 0;
    let cursorY = originY + (maxHeight - colHeight) / 2;

    for (const node of items) {
      positions.set(node.id, {
        x: cursorX + (colWidth - node.width) / 2,
        y: cursorY,
      });
      cursorY += node.height + nodeGap;
    }

    cursorX += colWidth + layerGap;
  }

  return positions;
}
