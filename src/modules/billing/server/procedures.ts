import { TRPCError } from "@trpc/server";
import { z } from "zod";

import {
  activatePass,
  confirmPassPayment,
  getSubscription,
  isPass,
  isPro,
  syncSubscription,
} from "@/lib/billing";
import {
  billingMode,
  cancelSubscription,
  createPassOrder,
  createSubscription,
  fetchSubscription,
  PRO_PRICE_INR,
  PRO_PRICE_PAISE,
  verifyCheckoutSignature,
  verifyOrderSignature,
} from "@/lib/razorpay";
import { createTRPCRouter, protectedProcedure } from "@/trpc/init";

/** Show a renewal reminder this long before a pass ends. */
const RENEW_REMINDER_MS = 5 * 24 * 60 * 60 * 1000;

const paymentFailed = () =>
  new TRPCError({
    code: "BAD_REQUEST",
    message: "We couldn't verify this payment. If you were charged, it will be refunded.",
  });

export const billingRouter = createTRPCRouter({
  status: protectedProcedure.query(async ({ ctx }) => {
    const sub = await getSubscription(ctx.auth.userId);
    const pro = isPro(sub);
    const endsAt = sub?.currentPeriodEnd ?? null;

    return {
      mode: billingMode(),
      configured: billingMode() !== "off",
      priceInr: PRO_PRICE_INR,
      plan: pro ? ("pro" as const) : ("free" as const),
      subscription: sub && pro
        ? {
            kind: isPass(sub) ? ("pass" as const) : ("subscription" as const),
            status: sub.status,
            currentPeriodEnd: endsAt,
            cancelAtPeriodEnd: sub.cancelAtPeriodEnd,
            renewSoon:
              isPass(sub) &&
              !!endsAt &&
              endsAt.getTime() - Date.now() < RENEW_REMINDER_MS,
          }
        : null,
    };
  }),

  /** Prepares Razorpay Checkout: a subscription, or an order for a 30-day pass. */
  startCheckout: protectedProcedure.mutation(async ({ ctx }) => {
    const userId = ctx.auth.userId;
    const mode = billingMode();
    const keyId = process.env.RAZORPAY_KEY_ID!;

    if (mode === "off") {
      throw new TRPCError({
        code: "PRECONDITION_FAILED",
        message: "Payments aren't set up yet. Try again later.",
      });
    }

    const existing = await getSubscription(userId);

    if (mode === "pass") {
      // A running auto-renewing subscription already covers the user.
      if (isPro(existing) && !isPass(existing)) {
        throw new TRPCError({ code: "CONFLICT", message: "You're already on Pro." });
      }
      const order = await createPassOrder(userId);
      return {
        mode: "pass" as const,
        keyId,
        orderId: order.id,
        amount: PRO_PRICE_PAISE,
      };
    }

    if (isPro(existing)) {
      throw new TRPCError({ code: "CONFLICT", message: "You're already on Pro." });
    }

    // Reuse a subscription checkout the user opened but didn't finish.
    if (existing?.status === "created" && !isPass(existing)) {
      const sub = await fetchSubscription(existing.razorpaySubscriptionId).catch(() => null);
      if (sub?.status === "created") {
        return { mode: "subscription" as const, keyId, subscriptionId: sub.id };
      }
    }

    const sub = await createSubscription(userId);
    await syncSubscription(userId, sub, { cancelAtPeriodEnd: false });
    return { mode: "subscription" as const, keyId, subscriptionId: sub.id };
  }),

  /** Confirms what Checkout reports, with Razorpay, then activates Pro. */
  verifyPayment: protectedProcedure
    .input(
      z.union([
        z.object({
          razorpay_payment_id: z.string().min(1),
          razorpay_order_id: z.string().min(1),
          razorpay_signature: z.string().min(1),
        }),
        z.object({
          razorpay_payment_id: z.string().min(1),
          razorpay_subscription_id: z.string().min(1),
          razorpay_signature: z.string().min(1),
        }),
      ])
    )
    .mutation(async ({ input, ctx }) => {
      const userId = ctx.auth.userId;

      if ("razorpay_order_id" in input) {
        const signed = verifyOrderSignature({
          orderId: input.razorpay_order_id,
          paymentId: input.razorpay_payment_id,
          signature: input.razorpay_signature,
        });
        if (!signed) throw paymentFailed();

        let orderUser: string;
        try {
          orderUser = await confirmPassPayment(input.razorpay_order_id, input.razorpay_payment_id);
        } catch {
          throw paymentFailed();
        }
        if (orderUser !== userId) throw paymentFailed();

        const saved = await activatePass(userId, input.razorpay_order_id, input.razorpay_payment_id);
        return { plan: isPro(saved) ? "pro" : "free", endsAt: saved?.currentPeriodEnd ?? null };
      }

      const existing = await getSubscription(userId);
      const signed =
        existing?.razorpaySubscriptionId === input.razorpay_subscription_id &&
        verifyCheckoutSignature({
          paymentId: input.razorpay_payment_id,
          subscriptionId: input.razorpay_subscription_id,
          signature: input.razorpay_signature,
        });
      if (!signed) throw paymentFailed();

      const sub = await fetchSubscription(input.razorpay_subscription_id);
      const saved = await syncSubscription(userId, sub, { paymentId: input.razorpay_payment_id });
      return { plan: isPro(saved) ? "pro" : "free", endsAt: saved.currentPeriodEnd };
    }),

  /** Cancels an auto-renewing subscription at the end of the paid month. */
  cancel: protectedProcedure.mutation(async ({ ctx }) => {
    const userId = ctx.auth.userId;
    const existing = await getSubscription(userId);
    if (!existing || !isPro(existing) || isPass(existing) || existing.cancelAtPeriodEnd) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "There's no active subscription to cancel." });
    }

    const sub = await cancelSubscription(existing.razorpaySubscriptionId, true);
    await syncSubscription(userId, sub, { cancelAtPeriodEnd: true });
    return { ok: true };
  }),
});
