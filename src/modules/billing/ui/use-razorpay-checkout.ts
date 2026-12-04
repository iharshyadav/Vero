"use client";

import { useCallback, useState } from "react";
import { useUser } from "@clerk/nextjs";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { useTRPC } from "@/trpc/client";

const CHECKOUT_SRC = "https://checkout.razorpay.com/v1/checkout.js";

type RazorpayResponse =
  | { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string }
  | { razorpay_payment_id: string; razorpay_subscription_id: string; razorpay_signature: string };

interface RazorpayInstance {
  open: () => void;
  on: (event: "payment.failed", cb: (res: { error: { description?: string } }) => void) => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

let scriptPromise: Promise<void> | null = null;

function loadCheckoutScript() {
  if (window.Razorpay) return Promise.resolve();
  scriptPromise ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = CHECKOUT_SRC;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      scriptPromise = null;
      reject(new Error("Couldn't load Razorpay. Check your connection and try again."));
    };
    document.body.appendChild(script);
  });
  return scriptPromise;
}

/** Opens Razorpay Checkout for the Pro subscription and activates it on success. */
export function useRazorpayCheckout() {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const { user } = useUser();
  const [opening, setOpening] = useState(false);

  const refresh = useCallback(() => {
    queryClient.invalidateQueries(trpc.billing.status.queryFilter());
    queryClient.invalidateQueries(trpc.usage.status.queryFilter());
  }, [queryClient, trpc]);

  const startCheckout = useMutation(trpc.billing.startCheckout.mutationOptions());
  const verifyPayment = useMutation(
    trpc.billing.verifyPayment.mutationOptions({
      onSuccess: () => {
        toast.success("You're on Pro. 100 credits are ready to use.");
        refresh();
      },
      onError: (error) => toast.error(error.message),
    })
  );

  const open = useCallback(async () => {
    setOpening(true);
    try {
      const [session] = await Promise.all([
        startCheckout.mutateAsync(),
        loadCheckoutScript(),
      ]);
      if (!window.Razorpay) throw new Error("Razorpay didn't load. Try again.");

      const checkout = new window.Razorpay({
        key: session.keyId,
        ...(session.mode === "pass"
          ? {
              order_id: session.orderId,
              amount: session.amount,
              currency: "INR",
              description: "Vero Pro, 30 days",
            }
          : {
              subscription_id: session.subscriptionId,
              description: "Vero Pro, monthly",
            }),
        name: "Vero",
        prefill: {
          name: user?.fullName ?? undefined,
          email: user?.primaryEmailAddress?.emailAddress ?? undefined,
        },
        theme: { color: "#2c46e6" },
        handler: (response: RazorpayResponse) => verifyPayment.mutate(response),
        modal: { ondismiss: () => setOpening(false) },
      });
      checkout.on("payment.failed", (res) =>
        toast.error(res.error.description ?? "The payment didn't go through.")
      );
      checkout.open();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't start checkout.");
    } finally {
      setOpening(false);
    }
  }, [startCheckout, verifyPayment, user]);

  return { open, pending: opening || verifyPayment.isPending };
}
