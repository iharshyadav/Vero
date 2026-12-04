"use client";

import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useRazorpayCheckout } from "@/modules/billing/ui/use-razorpay-checkout";
import { useTRPC } from "@/trpc/client";

function useBilling() {
  const trpc = useTRPC();
  const { isSignedIn, isLoaded } = useAuth();
  const query = useQuery(
    trpc.billing.status.queryOptions(undefined, { enabled: !!isSignedIn })
  );
  return { isLoaded, isSignedIn: !!isSignedIn, ...query };
}

export function FreePlanAction() {
  const { isLoaded, isSignedIn, data } = useBilling();

  if (!isLoaded || (isSignedIn && !data)) return <Skeleton className="h-10 w-full" />;
  if (!isSignedIn) {
    return (
      <Button asChild className="w-full" size="lg" variant="outline">
        <Link href="/sign-up">Start building</Link>
      </Button>
    );
  }
  return (
    <Button className="w-full" size="lg" variant="outline" disabled>
      {data?.plan === "free" ? "Your current plan" : "Included in Pro"}
    </Button>
  );
}

function CancelSubscription({ periodEnd }: { periodEnd: Date | null }) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const cancel = useMutation(
    trpc.billing.cancel.mutationOptions({
      onSuccess: () => {
        toast.success("Subscription cancelled. Pro stays on until the end of this month.");
        queryClient.invalidateQueries(trpc.billing.status.queryFilter());
      },
      onError: (error) => toast.error(error.message),
    })
  );

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <button
          type="button"
          className="text-sm text-muted-foreground underline underline-offset-2 hover:text-ink"
        >
          Cancel subscription
        </button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Cancel Vero Pro?</AlertDialogTitle>
          <AlertDialogDescription>
            You won&apos;t be charged again. Pro and its credits stay available
            {periodEnd ? ` until ${format(periodEnd, "d MMMM yyyy")}` : " until the end of this billing month"}
            , then your account moves to the Free plan.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep Pro</AlertDialogCancel>
          <AlertDialogAction
            className="bg-destructive text-white hover:bg-destructive/90"
            disabled={cancel.isPending}
            onClick={() => cancel.mutate()}
          >
            Cancel subscription
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function ProPlanAction() {
  const { isLoaded, isSignedIn, data } = useBilling();
  const checkout = useRazorpayCheckout();

  if (!isLoaded || (isSignedIn && !data)) return <Skeleton className="h-10 w-full" />;

  if (!isSignedIn) {
    return (
      <Button asChild className="w-full" size="lg">
        <Link href="/sign-up">Sign up to upgrade</Link>
      </Button>
    );
  }

  if (data!.plan === "pro") {
    const sub = data!.subscription;
    const end = sub?.currentPeriodEnd ? format(sub.currentPeriodEnd, "d MMMM yyyy") : null;

    if (sub?.kind === "pass") {
      return (
        <div className="space-y-3">
          <Button
            className="w-full"
            size="lg"
            variant={sub.renewSoon ? "default" : "outline"}
            onClick={checkout.open}
            disabled={checkout.pending}
          >
            {checkout.pending && <Loader2Icon className="animate-spin" />}
            Add 30 days for ₹{data!.priceInr}
          </Button>
          <p className="text-center text-sm text-muted-foreground">
            {end ? `Pro until ${end}.` : "You're on Pro."} Adding days extends it from that date.
          </p>
        </div>
      );
    }

    return (
      <div className="space-y-3">
        <Button className="w-full" size="lg" disabled>
          Your current plan
        </Button>
        <p className="text-center text-sm text-muted-foreground">
          {sub?.cancelAtPeriodEnd
            ? `Cancelled. Pro stays on until ${end ?? "the end of this month"}.`
            : end
              ? `Renews on ${end}.`
              : "Renews monthly."}
        </p>
        {!sub?.cancelAtPeriodEnd && (
          <div className="text-center">
            <CancelSubscription periodEnd={sub?.currentPeriodEnd ?? null} />
          </div>
        )}
      </div>
    );
  }

  if (!data!.configured) {
    return (
      <Button className="w-full" size="lg" disabled>
        Upgrades open soon
      </Button>
    );
  }

  if (data!.mode === "pass") {
    return (
      <div className="space-y-3">
        <Button className="w-full" size="lg" onClick={checkout.open} disabled={checkout.pending}>
          {checkout.pending && <Loader2Icon className="animate-spin" />}
          Get Pro for ₹{data!.priceInr}
        </Button>
        <p className="text-center text-sm text-muted-foreground">
          One payment for 30 days of Pro. It doesn&apos;t renew automatically.
        </p>
      </div>
    );
  }

  return (
    <Button className="w-full" size="lg" onClick={checkout.open} disabled={checkout.pending}>
      {checkout.pending && <Loader2Icon className="animate-spin" />}
      Upgrade for ₹{data!.priceInr} a month
    </Button>
  );
}
