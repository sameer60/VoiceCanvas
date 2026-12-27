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

export interface ExternalNotice {
  id: number;
  ok: boolean;
  message: string;
}

interface CommandBarProps {
  isCanvasEmpty?: boolean;
  notice?: ExternalNotice | null;
  onRunCommand: (command: string) => Promise<CommandRunResult>;
}

const EXAMPLE_COMMANDS = [
  "Draw a client, an API server and a database",
  "Draw a load balancer and two API servers",
  "Draw a CI pipeline with build, test and deploy",
];

export function CommandBar({
  isCanvasEmpty = false,
  notice = null,
  onRunCommand,
}: CommandBarProps) {
  const [command, setCommand] = useState("");
  const [doneMessage, setDoneMessage] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const doneTimerRef = useRef<number | null>(null);
  const executeRef = useRef<(rawText: string) => Promise<void>>(async () => {});

  const handleTranscript = useCallback((text: string) => {
    setCommand(text);
  }, []);

  const handleTranscriptComplete = useCallback((text: string) => {
    setCommand(text);
    inputRef.current?.focus();
    void executeRef.current(text);
  }, []);

  const {
    status,
    errorMessage,
    isListening,
    startListening,
    stopListening,
    setStatus,
    setErrorMessage,
  } = usePushToTalk({
    onTranscript: handleTranscript,
    onTranscriptComplete: handleTranscriptComplete,
  });

  useEffect(() => {
    return () => {
      if (doneTimerRef.current !== null) {
        window.clearTimeout(doneTimerRef.current);
      }
    };
  }, []);

  const scheduleIdleReset = useCallback(
    (delayMs: number) => {
      if (doneTimerRef.current !== null) {
        window.clearTimeout(doneTimerRef.current);
      }
      doneTimerRef.current = window.setTimeout(() => {
        setStatus("idle");
        setDoneMessage(null);
      }, delayMs);
    },
    [setStatus],
  );

  const executeCommandText = async (rawText: string): Promise<void> => {
    const trimmed = rawText.trim();
    if (!trimmed || status === "thinking") {
      return;
    }

    if (doneTimerRef.current !== null) {
      window.clearTimeout(doneTimerRef.current);
      doneTimerRef.current = null;
    }

    if (isListening) {
      stopListening(false);
    }

    setCommand(trimmed);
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
      scheduleIdleReset(2500);
    }
  };

  useEffect(() => {
    executeRef.current = executeCommandText;
  });

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    void executeCommandText(command);
  };

  const handleMicClick = (): void => {
    if (isListening) {
      stopListening(true);
    } else {
      startListening();
    }
  };

  const displayedStatus =
    status === "idle" && notice ? (notice.ok ? "done" : "error") : status;
  const displayedError =
    status === "idle" && notice && !notice.ok ? notice.message : errorMessage;
  const displayedDone =
    status === "idle" && notice && notice.ok ? notice.message : doneMessage;

  const showExamples =
    isCanvasEmpty && displayedStatus === "idle" && command.trim().length === 0;
  const canSubmit = command.trim().length > 0 && status !== "thinking";

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-20 flex flex-col items-center gap-2 px-4">
      <StatusPill
        status={displayedStatus}
        errorMessage={displayedError}
        doneMessage={displayedDone}
      />

      {showExamples ? (
        <div
          aria-label="Example commands"
          className="pointer-events-auto flex flex-wrap items-center justify-center gap-2"
        >
          {EXAMPLE_COMMANDS.map((example) => (
            <button
              key={example}
              type="button"
              onClick={() => {
                void executeCommandText(example);
              }}
              className="rounded-full border border-border bg-surface px-3 py-1 text-[12px] text-text-muted transition-colors duration-150 ease-out hover:border-accent hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              {example}
            </button>
          ))}
        </div>
      ) : null}

      <form
        onSubmit={handleSubmit}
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
