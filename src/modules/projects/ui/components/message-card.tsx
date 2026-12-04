import { format } from "date-fns";
import { AlertCircleIcon, AppWindowIcon } from "lucide-react";

import { LogoMark } from "@/components/brand/logo";
import { cn } from "@/lib/utils";

import type { ProjectFragment, ProjectMessage } from "../../types";

function UserMessage({ content }: { content: string }) {
  return (
    <div className="flex justify-end">
      <div className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-cobalt-soft px-4 py-2.5 text-[14.5px] leading-relaxed text-ink">
        {content}
      </div>
    </div>
  );
}

function BuildButton({
  fragment,
  version,
  active,
  onSelect,
}: {
  fragment: ProjectFragment;
  version: number;
  active: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={active}
      className={cn(
        "flex w-full max-w-sm items-center gap-3 rounded-lg border bg-sheet px-3 py-2.5 text-left transition-colors hover:border-cobalt/60",
        active && "border-cobalt ring-1 ring-cobalt"
      )}
    >
      <span
        className={cn(
          "flex size-8 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground",
          active && "bg-cobalt text-primary-foreground"
        )}
      >
        <AppWindowIcon className="size-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">{fragment.title}</span>
        <span className="block text-xs text-muted-foreground">
          Version {version}
          {active ? ", showing now" : ""}
        </span>
      </span>
    </button>
  );
}

export function AssistantHeader({ time }: { time?: Date }) {
  return (
    <div className="mb-2 flex items-center gap-2">
      <LogoMark className="size-5" />
      <span className="text-sm font-semibold">Vero</span>
      {time && (
        <time
          dateTime={time.toISOString()}
          className="text-xs text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100"
        >
          {format(time, "HH:mm, MMM d")}
        </time>
      )}
    </div>
  );
}

interface MessageCardProps {
  message: ProjectMessage;
  version: number | null;
  isActive: boolean;
  onSelectFragment: (fragmentId: string) => void;
}

export function MessageCard({ message, version, isActive, onSelectFragment }: MessageCardProps) {
  if (message.role === "USER") return <UserMessage content={message.content} />;

  const isError = message.type === "ERROR";

  return (
    <div className="group">
      <AssistantHeader time={message.createdAt} />
      <div className="space-y-3 pl-7">
        <p
          className={cn(
            "whitespace-pre-wrap text-[14.5px] leading-relaxed",
            isError && "flex gap-2 text-danger"
          )}
        >
          {isError && <AlertCircleIcon className="mt-0.5 size-4 shrink-0" />}
          {message.content}
        </p>
        {message.fragment && !isError && version !== null && (
          <BuildButton
            fragment={message.fragment}
            version={version}
            active={isActive}
            onSelect={() => onSelectFragment(message.fragment!.id)}
          />
        )}
      </div>
    </div>
  );
}
