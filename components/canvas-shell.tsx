"use client";

import dynamic from "next/dynamic";
import { Moon, Sun } from "lucide-react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { CanvasErrorBoundary } from "@/components/canvas-error-boundary";
import {
  CommandBar,
  type CommandRunResult,
  type ExternalNotice,
} from "@/components/command-bar";
import type {
  CanvasTheme,
  ExcalidrawImperativeAPI,
} from "@/components/excalidraw-canvas";
import { ExportMenu } from "@/components/export-menu";
import { TemplatesMenu } from "@/components/templates-menu";
import { Button } from "@/components/ui/button";
import {
  buildCanvasSnapshot,
  CommandResponseSchema,
  executeActions,
  type ExcalidrawElementSkeletonLike,
} from "@/lib/actions";
import { exportScene, type ExportFormat } from "@/lib/export";
import { hasActiveElements, saveSceneElements } from "@/lib/storage";
import type { DiagramTemplate } from "@/lib/templates";

const THEME_STORAGE_KEY = "voice-canvas-theme";
const AUTOSAVE_DEBOUNCE_MS = 400;
const themeListeners = new Set<() => void>();

function subscribeTheme(listener: () => void): () => void {
  themeListeners.add(listener);
  const handleStorage = (event: StorageEvent): void => {
    if (event.key === THEME_STORAGE_KEY) {
      listener();
    }
  };
  window.addEventListener("storage", handleStorage);
  return () => {
    themeListeners.delete(listener);
    window.removeEventListener("storage", handleStorage);
  };
}

function getThemeSnapshot(): CanvasTheme {
  try {
    return window.localStorage.getItem(THEME_STORAGE_KEY) === "dark"
      ? "dark"
      : "light";
  } catch {
    return "light";
  }
}

function getServerThemeSnapshot(): CanvasTheme {
  return "light";
}

function setStoredTheme(next: CanvasTheme): void {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, next);
  } catch {
    // Ignore storage errors in restricted browsing modes.
  }
  themeListeners.forEach((listener) => listener());
}

const ExcalidrawCanvas = dynamic(
  () =>
    import("@/components/excalidraw-canvas").then((mod) => ({
      default: mod.ExcalidrawCanvas,
    })),
  {
    ssr: false,
    loading: () => (
      <div
        role="status"
        className="flex h-full w-full items-center justify-center bg-background text-[14px] text-text-muted"
      >
        Loading canvas
      </div>
    ),
  },
);

export function CanvasShell() {
  const theme = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getServerThemeSnapshot,
  );
  const [isCanvasEmpty, setIsCanvasEmpty] = useState(true);
  const [notice, setNotice] = useState<ExternalNotice | null>(null);
  const apiRef = useRef<ExcalidrawImperativeAPI | null>(null);
  const saveTimerRef = useRef<number | null>(null);
  const noticeTimerRef = useRef<number | null>(null);
  const noticeSeqRef = useRef(0);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [theme]);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
      }
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
      }
    };
  }, []);

  const showNotice = useCallback((ok: boolean, message: string) => {
    noticeSeqRef.current += 1;
    setNotice({ id: noticeSeqRef.current, ok, message });
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = window.setTimeout(() => {
      setNotice(null);
    }, 2500);
  }, []);

  const handleApiReady = useCallback((api: ExcalidrawImperativeAPI) => {
    apiRef.current = api;
    setIsCanvasEmpty(!hasActiveElements(api.getSceneElements()));
  }, []);

  const handleSceneChange = useCallback(
    (elements: ReturnType<ExcalidrawImperativeAPI["getSceneElements"]>) => {
      setIsCanvasEmpty(!hasActiveElements(elements));
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
      }
      saveTimerRef.current = window.setTimeout(() => {
        saveSceneElements(elements);
      }, AUTOSAVE_DEBOUNCE_MS);
    },
    [],
  );

  const handleExport = useCallback(
    async (format: ExportFormat): Promise<void> => {
      const api = apiRef.current;
      if (!api) {
        showNotice(false, "Canvas is still loading. Try again.");
        return;
      }
      const result = await exportScene(api, format, theme);
      showNotice(result.ok, result.message);
    },
    [showNotice, theme],
  );

  const handleSelectTemplate = useCallback(
    async (template: DiagramTemplate): Promise<void> => {
      const api = apiRef.current;
      if (!api) {
        showNotice(false, "Canvas is still loading. Try again.");
        return;
      }

      try {
        const { convertToExcalidrawElements } =
          await import("@excalidraw/excalidraw");
        const result = executeActions(
          api,
          template.actions,
          (skeletons: ExcalidrawElementSkeletonLike[]) =>
            convertToExcalidrawElements(skeletons),
        );

        if (result.appliedCount === 0) {
          showNotice(
            false,
            result.errors[0] ?? `Could not insert ${template.name}.`,
          );
          return;
        }

        const base = `Inserted ${template.name}`;
        showNotice(
          true,
          result.droppedCount > 0
            ? `${base} (${result.droppedCount} skipped)`
            : base,
        );
      } catch {
        showNotice(false, `Could not insert ${template.name}. Try again.`);
      }
    },
    [showNotice],
  );

  const handleRunCommand = useCallback(
    async (command: string): Promise<CommandRunResult> => {
      const api = apiRef.current;
      if (!api) {
        return {
          ok: false,
          message: "Canvas is still loading. Try again.",
        };
      }

      const snapshot = buildCanvasSnapshot(
        api.getSceneElements(),
        api.getAppState(),
      );

      let response: Response;
      try {
        response = await fetch("/api/command", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ command, snapshot }),
        });
      } catch {
        return {
          ok: false,
          message: "Could not reach the server. Try again.",
        };
      }

      let payload: unknown;
      try {
        payload = await response.json();
      } catch {
        return {
          ok: false,
          message: "Received an invalid response from the server.",
        };
      }

      if (!response.ok) {
        const errorMessage =
          typeof payload === "object" &&
          payload !== null &&
          "error" in payload &&
          typeof payload.error === "string"
            ? payload.error
            : "Could not run that command. Try again.";
        return { ok: false, message: errorMessage };
      }

      const parsed = CommandResponseSchema.safeParse(payload);
      if (!parsed.success) {
        return {
          ok: false,
          message: "Could not understand that. Try rephrasing.",
        };
      }

      const { convertToExcalidrawElements } =
        await import("@excalidraw/excalidraw");

      const result = executeActions(
        api,
        parsed.data.actions,
        (skeletons: ExcalidrawElementSkeletonLike[]) =>
          convertToExcalidrawElements(skeletons),
      );

      if (result.clarifyQuestion) {
        return { ok: true, message: result.clarifyQuestion, isClarify: true };
      }

      if (result.nextTheme) {
        const targetTheme: CanvasTheme =
          result.nextTheme === "toggle"
            ? theme === "light"
              ? "dark"
              : "light"
            : result.nextTheme;
        setStoredTheme(targetTheme);

        if (result.appliedCount === 1) {
          return {
            ok: true,
            message: `Switched to ${targetTheme} theme`,
          };
        }
      }

      if (result.appliedCount === 0) {
        return {
          ok: false,
          message:
            result.errors[0] ?? "Could not understand that. Try rephrasing.",
        };
      }

      const droppedTotal = parsed.data.droppedCount + result.droppedCount;
      const base =
        result.appliedCount === 1
          ? "Applied 1 action"
          : `Applied ${result.appliedCount} actions`;

      return {
        ok: true,
        message: droppedTotal > 0 ? `${base} (${droppedTotal} skipped)` : base,
      };
    },
    [theme],
  );

  const toggleTheme = (): void => {
    setStoredTheme(theme === "light" ? "dark" : "light");
  };

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-background text-text">
      <header className="flex h-12 shrink-0 items-center justify-between border-b border-border bg-surface px-4">
        <span className="text-[14px] font-semibold tracking-tight text-text">
          Voice Canvas
        </span>
        <div className="flex items-center gap-2">
          <TemplatesMenu onSelectTemplate={handleSelectTemplate} />
          <ExportMenu onExport={handleExport} />
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleTheme}
            aria-label={
              theme === "light"
                ? "Switch to dark theme"
                : "Switch to light theme"
            }
          >
            {theme === "light" ? (
              <Moon className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Sun className="h-4 w-4" aria-hidden="true" />
            )}
          </Button>
        </div>
      </header>
      <main className="relative flex-1 overflow-hidden">
        <CanvasErrorBoundary>
          <ExcalidrawCanvas
            theme={theme}
            onApiReady={handleApiReady}
            onSceneChange={handleSceneChange}
          />
        </CanvasErrorBoundary>
        <CommandBar
          isCanvasEmpty={isCanvasEmpty}
          notice={notice}
          onRunCommand={handleRunCommand}
        />
      </main>
    </div>
  );
}
