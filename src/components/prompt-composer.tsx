"use client";

import { forwardRef, useId } from "react";
import TextareaAutosize from "react-textarea-autosize";
import { ArrowUpIcon, Loader2Icon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface PromptComposerProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  placeholder: string;
  pending?: boolean;
  disabled?: boolean;
  /** Extra content on the left of the footer row (credit note, hints). */
  footer?: React.ReactNode;
  minRows?: number;
  maxRows?: number;
  className?: string;
  autoFocus?: boolean;
  label: string;
}

/**
 * The prompt box used on the home page and in the project chat.
 * Enter sends, Shift+Enter adds a new line.
 */
export const PromptComposer = forwardRef<HTMLTextAreaElement, PromptComposerProps>(
  function PromptComposer(
    {
      value,
      onChange,
      onSubmit,
      placeholder,
      pending = false,
      disabled = false,
      footer,
      minRows = 3,
      maxRows = 10,
      className,
      autoFocus,
      label,
    },
    ref
  ) {
    const id = useId();
    const canSend = !pending && !disabled && value.trim().length > 0;

    return (
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (canSend) onSubmit();
        }}
        className={cn(
          "group/composer rounded-xl border border-input bg-sheet shadow-composer transition-colors",
          "focus-within:border-cobalt",
          className
        )}
      >
        <label className="sr-only" htmlFor={id}>
          {label}
        </label>
        <TextareaAutosize
          id={id}
          ref={ref}
          value={value}
          autoFocus={autoFocus}
          disabled={pending}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              if (canSend) onSubmit();
            }
          }}
          minRows={minRows}
          maxRows={maxRows}
          placeholder={placeholder}
          className="block w-full resize-none bg-transparent px-4 pt-4 text-[15px] leading-relaxed text-ink outline-none placeholder:text-muted-foreground/80 disabled:opacity-60 scrollbar-thin"
        />
        <div className="flex items-center justify-between gap-3 px-3 pb-3 pt-1">
          <div className="min-w-0 truncate pl-1 text-xs text-muted-foreground">
            {footer}
          </div>
          <Button
            type="submit"
            size="icon"
            disabled={!canSend}
            aria-label={pending ? "Sending" : "Send"}
            className="size-9 shrink-0 rounded-lg"
          >
            {pending ? <Loader2Icon className="animate-spin" /> : <ArrowUpIcon />}
          </Button>
        </div>
      </form>
    );
  }
);
