"use client";

import "@excalidraw/excalidraw/index.css";
import { Excalidraw } from "@excalidraw/excalidraw";

export type CanvasTheme = "light" | "dark";

interface ExcalidrawCanvasProps {
  theme: CanvasTheme;
}

export function ExcalidrawCanvas({ theme }: ExcalidrawCanvasProps) {
  return (
    <div className="h-full w-full">
      <Excalidraw theme={theme} />
    </div>
  );
}
