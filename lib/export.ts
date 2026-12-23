import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { hasActiveElements } from "@/lib/storage";

export type ExportFormat = "png" | "svg" | "excalidraw";

export interface ExportResult {
  ok: boolean;
  message: string;
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export async function exportScene(
  api: ExcalidrawImperativeAPI,
  format: ExportFormat,
  theme: "light" | "dark",
): Promise<ExportResult> {
  const elements = api.getSceneElements();
  if (!hasActiveElements(elements)) {
    return { ok: false, message: "Nothing to export." };
  }

  const appState = {
    ...api.getAppState(),
    exportWithDarkMode: theme === "dark",
    exportBackground: true,
  };
  const files = api.getFiles();

  try {
    const excalidraw = await import("@excalidraw/excalidraw");

    if (format === "png") {
      const blob = await excalidraw.exportToBlob({
        elements,
        appState,
        files,
        mimeType: "image/png",
      });
      triggerDownload(blob, "voice-canvas.png");
      return { ok: true, message: "Exported PNG" };
    }

    if (format === "svg") {
      const svg = await excalidraw.exportToSvg({
        elements,
        appState,
        files,
      });
      const serialized = new XMLSerializer().serializeToString(svg);
      const blob = new Blob([serialized], {
        type: "image/svg+xml;charset=utf-8",
      });
      triggerDownload(blob, "voice-canvas.svg");
      return { ok: true, message: "Exported SVG" };
    }

    const json = excalidraw.serializeAsJSON(elements, appState, files, "local");
    const blob = new Blob([json], { type: "application/json" });
    triggerDownload(blob, "voice-canvas.excalidraw");
    return { ok: true, message: "Exported file" };
  } catch {
    return { ok: false, message: "Could not export the diagram. Try again." };
  }
}
