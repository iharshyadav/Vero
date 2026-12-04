"use client";

import { useEffect, useState } from "react";

import { AssistantHeader } from "./message-card";

const PHASES = [
  { after: 0, label: "Reading your request" },
  { after: 8, label: "Starting a sandbox" },
  { after: 20, label: "Writing components" },
  { after: 60, label: "Wiring up interactions" },
  { after: 120, label: "Checking the build" },
  { after: 200, label: "Still working, larger apps take longer" },
];

function formatElapsed(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m > 0 ? `${m}m ${s.toString().padStart(2, "0")}s` : `${s}s`;
}

export function MessageLoading({ since }: { since: Date }) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const elapsed = Math.max(0, Math.floor((now - since.getTime()) / 1000));
  const phase = [...PHASES].reverse().find((p) => elapsed >= p.after) ?? PHASES[0];

  return (
    <div aria-live="polite">
      <AssistantHeader />
      <div className="flex items-center gap-3 pl-7 text-[14.5px]">
        <span className="relative flex size-2.5">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-marker opacity-75" />
          <span className="relative inline-flex size-2.5 rounded-full bg-marker" />
        </span>
        <span>{phase.label}</span>
        <span className="text-sm text-muted-foreground tabular-nums">
          {formatElapsed(elapsed)}
        </span>
      </div>
    </div>
  );
}
