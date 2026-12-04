"use client";

import { useAuth } from "@clerk/nextjs";
import { useQuery } from "@tanstack/react-query";
import { differenceInCalendarDays, format } from "date-fns";
import { Loader2Icon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useTRPC } from "@/trpc/client";

import { useRazorpayCheckout } from "./use-razorpay-checkout";

export function usePassEnding() {
  const trpc = useTRPC();
  const { isSignedIn } = useAuth();
  const { data } = useQuery(
    trpc.billing.status.queryOptions(undefined, { enabled: !!isSignedIn })
  );
  const sub = data?.subscription;
  if (!data || sub?.kind !== "pass" || !sub.currentPeriodEnd) return null;
  return {
    endsAt: sub.currentPeriodEnd,
    daysLeft: Math.max(0, differenceInCalendarDays(sub.currentPeriodEnd, new Date())),
    renewSoon: sub.renewSoon,
    priceInr: data.priceInr,
  };
}

export function daysLeftLabel(days: number) {
  return days === 0 ? "today" : days === 1 ? "tomorrow" : `in ${days} days`;
}

/** A strip shown when a 30-day Pro pass is about to run out. */
export function RenewReminder() {
  const ending = usePassEnding();
  const checkout = useRazorpayCheckout();
  if (!ending?.renewSoon) return null;

  return (
    <div
      role="status"
      className="flex flex-col gap-3 rounded-xl border border-marker bg-marker/15 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
    >
      <p className="text-sm">
        <span className="font-medium">Your Pro ends {daysLeftLabel(ending.daysLeft)}</span>
        <span className="text-muted-foreground"> ({format(ending.endsAt, "d MMMM")}). </span>
        Add 30 days to keep 100 credits a month.
      </p>
      <Button size="sm" onClick={checkout.open} disabled={checkout.pending} className="shrink-0">
        {checkout.pending && <Loader2Icon className="animate-spin" />}
        Renew for ₹{ending.priceInr}
      </Button>
    </div>
  );
}
