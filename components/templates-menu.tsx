"use client";

import { LayoutTemplate } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { DIAGRAM_TEMPLATES, type DiagramTemplate } from "@/lib/templates";

interface TemplatesMenuProps {
  disabled?: boolean;
  onSelectTemplate: (template: DiagramTemplate) => Promise<void>;
}

export function TemplatesMenu({
  disabled = false,
  onSelectTemplate,
}: TemplatesMenuProps) {
  const [open, setOpen] = useState(false);
  const [inserting, setInserting] = useState(false);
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

  const handleSelect = async (template: DiagramTemplate): Promise<void> => {
    setOpen(false);
    setInserting(true);
    try {
      await onSelectTemplate(template);
    } finally {
      setInserting(false);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <Button
        variant="ghost"
        size="default"
        disabled={disabled || inserting}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Insert diagram template"
        onClick={() => setOpen((current) => !current)}
        className="text-text"
      >
        <LayoutTemplate className="h-4 w-4" aria-hidden="true" />
        <span>{inserting ? "Inserting" : "Templates"}</span>
      </Button>

      {open ? (
        <div
          role="menu"
          aria-label="Diagram templates"
          className="absolute right-0 top-10 z-30 w-64 rounded-[var(--radius-control)] border border-border bg-surface p-1 shadow-[var(--shadow-command-bar)]"
        >
          {DIAGRAM_TEMPLATES.map((template) => (
            <button
              key={template.id}
              type="button"
              role="menuitem"
              onClick={() => {
                void handleSelect(template);
              }}
              className="flex w-full flex-col rounded-[var(--radius-control)] px-3 py-2 text-left transition-colors duration-150 ease-out hover:bg-background focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent"
            >
              <span className="text-[14px] font-medium text-text">
                {template.name}
              </span>
              <span className="text-[12px] text-text-muted">
                {template.description}
              </span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
