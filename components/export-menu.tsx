"use client";

import { Download } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import type { ExportFormat } from "@/lib/export";

interface ExportMenuProps {
  disabled?: boolean;
  onExport: (format: ExportFormat) => Promise<void>;
}

const EXPORT_OPTIONS: { format: ExportFormat; label: string }[] = [
  { format: "png", label: "PNG image" },
  { format: "svg", label: "SVG vector" },
  { format: "excalidraw", label: "Excalidraw file" },
];

export function ExportMenu({ disabled = false, onExport }: ExportMenuProps) {
  const [open, setOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    const handlePointerDown = (event: MouseEvent): void => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("mousedown", handlePointerDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("mousedown", handlePointerDown);
    };
  }, [open]);

  const handleSelect = async (format: ExportFormat): Promise<void> => {
    setOpen(false);
    setExporting(true);
    try {
      await onExport(format);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <Button
        variant="ghost"
        size="default"
        disabled={disabled || exporting}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Export diagram"
        onClick={() => setOpen((current) => !current)}
        className="text-text"
      >
        <Download className="h-4 w-4" aria-hidden="true" />
        <span>{exporting ? "Exporting" : "Export"}</span>
      </Button>

      {open ? (
        <div
          role="menu"
          aria-label="Export options"
          className="absolute right-0 top-10 z-30 w-48 rounded-[var(--radius-control)] border border-border bg-surface p-1 shadow-[var(--shadow-command-bar)]"
        >
          {EXPORT_OPTIONS.map((option) => (
            <button
              key={option.format}
              type="button"
              role="menuitem"
              onClick={() => {
                void handleSelect(option.format);
              }}
              className="flex w-full items-center rounded-[var(--radius-control)] px-3 py-2 text-left text-[14px] text-text transition-colors duration-150 ease-out hover:bg-background focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent"
            >
              {option.label}
            </button>
          ))}
          <div className="my-1 border-t border-border" />
          <p className="px-3 py-1.5 text-[12px] text-text-muted">
            Canvas by Excalidraw (MIT)
          </p>
        </div>
      ) : null}
    </div>
  );
}
