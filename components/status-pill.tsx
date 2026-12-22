"use client";

import type { CommandStatus } from "@/lib/speech";
import { cn } from "@/lib/utils";

interface StatusPillProps {
  status: CommandStatus;
  errorMessage: string | null;
  doneMessage?: string | null;
}

function getStatusLabel(
  status: CommandStatus,
  errorMessage: string | null,
  doneMessage?: string | null,
): string {
  switch (status) {
    case "listening":
      return "Listening";
    case "transcribing":
      return "Transcribing";
    case "thinking":
      return "Thinking";
    case "done":
      return doneMessage ?? "Done";
    case "error":
      return errorMessage ?? "Could not complete that command.";
    case "idle":
      return "";
  }
}

export function StatusPill({
  status,
  errorMessage,
  doneMessage,
}: StatusPillProps) {
  if (status === "idle") {
    return null;
  }

  const label = getStatusLabel(status, errorMessage, doneMessage);
  const isError = status === "error";
  const isListening = status === "listening";

  return (
    <div
      role={isError ? "alert" : "status"}
      aria-live="polite"
      className={cn(
        "inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 text-[12px] font-medium transition-opacity duration-150 ease-out",
        isError ? "text-recording" : "text-text-muted",
      )}
    >
      {isListening ? (
        <span
          aria-hidden="true"
          className="h-2 w-2 rounded-full bg-recording animate-recording-pulse"
        />
      ) : null}
      <span>{label}</span>
    </div>
  );
}
