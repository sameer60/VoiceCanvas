"use client";

import { ArrowUp, Mic, Square } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { StatusPill } from "@/components/status-pill";
import { usePushToTalk } from "@/components/use-push-to-talk";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface CommandRunResult {
  ok: boolean;
  message: string;
  isClarify?: boolean;
}

interface CommandBarProps {
  onRunCommand: (command: string) => Promise<CommandRunResult>;
}

export function CommandBar({ onRunCommand }: CommandBarProps) {
  const [command, setCommand] = useState("");
  const [doneMessage, setDoneMessage] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const doneTimerRef = useRef<number | null>(null);

  const handleTranscript = useCallback((text: string) => {
    setCommand(text);
  }, []);

  const {
    status,
    errorMessage,
    isListening,
    startListening,
    stopListening,
    setStatus,
    setErrorMessage,
  } = usePushToTalk({ onTranscript: handleTranscript });

  useEffect(() => {
    return () => {
      if (doneTimerRef.current !== null) {
        window.clearTimeout(doneTimerRef.current);
      }
    };
  }, []);

  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>,
  ): Promise<void> => {
    event.preventDefault();
    const trimmed = command.trim();
    if (!trimmed || status === "thinking") {
      return;
    }

    if (doneTimerRef.current !== null) {
      window.clearTimeout(doneTimerRef.current);
      doneTimerRef.current = null;
    }

    if (isListening) {
      stopListening();
    }

    setErrorMessage(null);
    setDoneMessage(null);
    setStatus("thinking");

    const result = await onRunCommand(trimmed);

    if (!result.ok) {
      setErrorMessage(result.message);
      setStatus("error");
      return;
    }

    setDoneMessage(result.message);
    setStatus("done");

    if (!result.isClarify) {
      setCommand("");
      doneTimerRef.current = window.setTimeout(() => {
        setStatus("idle");
        setDoneMessage(null);
      }, 2500);
    }
  };

  const handleMicClick = (): void => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  const canSubmit = command.trim().length > 0 && status !== "thinking";

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-20 flex flex-col items-center gap-2 px-4">
      <StatusPill
        status={status}
        errorMessage={errorMessage}
        doneMessage={doneMessage}
      />

      <form
        onSubmit={(event) => {
          void handleSubmit(event);
        }}
        className="pointer-events-auto flex w-full max-w-[560px] items-center gap-2 rounded-[var(--radius-command-bar)] border border-border bg-surface p-2 shadow-[var(--shadow-command-bar)]"
      >
        <Button
          type="button"
          variant={isListening ? "outline" : "ghost"}
          size="icon"
          onClick={handleMicClick}
          disabled={status === "thinking"}
          aria-pressed={isListening}
          aria-label={isListening ? "Stop listening" : "Start voice command"}
          className={cn(
            "shrink-0",
            isListening && "border-recording text-recording",
          )}
        >
          {isListening ? (
            <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
          ) : (
            <Mic className="h-4 w-4" aria-hidden="true" />
          )}
        </Button>

        <input
          ref={inputRef}
          type="text"
          value={command}
          onChange={(event) => {
            setCommand(event.target.value);
            if (status === "error" || status === "done") {
              setStatus("idle");
              setErrorMessage(null);
              setDoneMessage(null);
            }
          }}
          placeholder="Describe what to draw"
          aria-label="Diagram command"
          className="h-8 min-w-0 flex-1 bg-transparent px-1 text-[14px] text-text placeholder:text-text-muted focus-visible:outline-none"
        />

        <Button
          type="submit"
          variant="default"
          size="icon"
          disabled={!canSubmit}
          aria-label="Run command"
          className="shrink-0"
        >
          <ArrowUp className="h-4 w-4" aria-hidden="true" />
        </Button>
      </form>

      <p className="font-mono text-[12px] text-text-muted">
        Hold Alt + Space to talk
      </p>
    </div>
  );
}
