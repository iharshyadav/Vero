"use client";

import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { useQuery } from "@tanstack/react-query";
import { format, formatDistanceToNowStrict } from "date-fns";

import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { useTRPC } from "@/trpc/client";
import { daysLeftLabel, usePassEnding } from "@/modules/billing/ui/renew-reminder";

export function useUsage() {
  const trpc = useTRPC();
  const { isSignedIn } = useAuth();
  return useQuery(
    trpc.usage.status.queryOptions(undefined, { enabled: !!isSignedIn })
  );
}

export function CreditsMeter({
  remaining,
  total,
  className,
}: {
  remaining: number;
  total: number;
  className?: string;
}) {
  const pct = total > 0 ? Math.round((remaining / total) * 100) : 0;
  return (
    <div
      role="meter"
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={remaining}
      aria-label="Credits remaining"
      className={cn("h-1.5 w-full overflow-hidden rounded-full bg-muted", className)}
    >
      <div
        className={cn(
          "h-full rounded-full transition-[width] duration-500",
          remaining === 0 ? "bg-danger" : "bg-marker"
        )}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

export function CreditsIndicator() {
  const { data: usage, isPending } = useUsage();
  const passEnding = usePassEnding();

  if (isPending) return <Skeleton className="h-8 w-24" />;
  if (!usage) return null;

  const empty = usage.remaining === 0;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className={cn(
            "gap-2 bg-sheet font-normal tabular-nums",
            empty && "border-danger/40 text-danger"
          )}
        >
          <span
            aria-hidden
            className={cn("size-2 rounded-full", empty ? "bg-danger" : "bg-marker")}
          />
          {usage.remaining} {usage.remaining === 1 ? "credit" : "credits"}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 space-y-4">
        <div className="space-y-1">
          <p className="font-display text-lg font-semibold tracking-tight">
            {usage.plan === "pro" ? "Pro plan" : "Free plan"}
          </p>
          <p className="text-sm text-muted-foreground">
            Each prompt you send uses one credit. Builds that fail are refunded.
          </p>
        </div>
        <div className="space-y-2">
          <div className="flex items-baseline justify-between text-sm">
            <span className="tabular-nums">
              <strong className="font-semibold">{usage.remaining}</strong> of {usage.total} left
            </span>
            <span className="text-muted-foreground">
              {usage.resetsAt
                ? `Resets in ${formatDistanceToNowStrict(usage.resetsAt)}`
                : "Full allowance"}
            </span>
          </div>
          <CreditsMeter remaining={usage.remaining} total={usage.total} />
        </div>
        {passEnding && (
          <p className={cn("text-sm", passEnding.renewSoon ? "text-ink" : "text-muted-foreground")}>
            Pro ends {daysLeftLabel(passEnding.daysLeft)} ({format(passEnding.endsAt, "d MMMM")}).
          </p>
        )}
        <Button
          asChild
          size="sm"
          variant={usage.plan === "free" || passEnding?.renewSoon ? "default" : "outline"}
          className="w-full"
        >
          <Link href="/pricing">
            {usage.plan === "free"
              ? "Upgrade to Pro"
              : passEnding?.renewSoon
                ? "Renew Pro"
                : "Manage plan"}
          </Link>
        </Button>
      </PopoverContent>
    </Popover>
  );
}
