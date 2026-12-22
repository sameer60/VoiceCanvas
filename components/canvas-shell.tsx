"use client";

import dynamic from "next/dynamic";
import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import { CanvasErrorBoundary } from "@/components/canvas-error-boundary";
import { CommandBar } from "@/components/command-bar";
import type { CanvasTheme } from "@/components/excalidraw-canvas";
import { Button } from "@/components/ui/button";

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
  const [theme, setTheme] = useState<CanvasTheme>("light");

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [theme]);

  const toggleTheme = (): void => {
    setTheme((current) => (current === "light" ? "dark" : "light"));
  };

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-background text-text">
      <header className="flex h-12 shrink-0 items-center justify-between border-b border-border bg-surface px-4">
        <span className="text-[14px] font-semibold tracking-tight text-text">
          Voice Canvas
        </span>
        <Button
          variant="ghost"
          size="icon"
          onClick={toggleTheme}
          aria-label={
            theme === "light" ? "Switch to dark theme" : "Switch to light theme"
          }
        >
          {theme === "light" ? (
            <Moon className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Sun className="h-4 w-4" aria-hidden="true" />
          )}
        </Button>
      </header>
      <main className="relative flex-1 overflow-hidden">
        <CanvasErrorBoundary>
          <ExcalidrawCanvas theme={theme} />
        </CanvasErrorBoundary>
        <CommandBar />
      </main>
    </div>
  );
}
