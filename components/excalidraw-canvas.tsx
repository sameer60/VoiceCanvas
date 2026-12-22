"use client";

import "@excalidraw/excalidraw/index.css";
import {
  Excalidraw,
  convertToExcalidrawElements,
} from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";

export type CanvasTheme = "light" | "dark";
export { convertToExcalidrawElements };
export type { ExcalidrawImperativeAPI };

interface ExcalidrawCanvasProps {
  theme: CanvasTheme;
  onApiReady?: (api: ExcalidrawImperativeAPI) => void;
}

export function ExcalidrawCanvas({ theme, onApiReady }: ExcalidrawCanvasProps) {
  return (
    <div className="h-full w-full">
      <Excalidraw theme={theme} excalidrawAPI={onApiReady} />
    </div>
  );
}
