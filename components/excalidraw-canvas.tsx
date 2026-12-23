"use client";

import "@excalidraw/excalidraw/index.css";
import {
  Excalidraw,
  convertToExcalidrawElements,
} from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { useState } from "react";
import { loadSceneElements } from "@/lib/storage";

export type CanvasTheme = "light" | "dark";
export { convertToExcalidrawElements };
export type { ExcalidrawImperativeAPI };

type SceneElements = ReturnType<ExcalidrawImperativeAPI["getSceneElements"]>;

interface ExcalidrawCanvasProps {
  theme: CanvasTheme;
  onApiReady?: (api: ExcalidrawImperativeAPI) => void;
  onSceneChange?: (elements: SceneElements) => void;
}

export function ExcalidrawCanvas({
  theme,
  onApiReady,
  onSceneChange,
}: ExcalidrawCanvasProps) {
  const [initialElements] = useState<SceneElements>(() =>
    loadSceneElements<SceneElements[number]>(),
  );

  return (
    <div className="h-full w-full">
      <Excalidraw
        theme={theme}
        initialData={
          initialElements.length > 0 ? { elements: initialElements } : undefined
        }
        excalidrawAPI={onApiReady}
        onChange={(elements) => {
          onSceneChange?.(elements);
        }}
      />
    </div>
  );
}
