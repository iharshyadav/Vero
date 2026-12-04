import "server-only";

import type { Subscription } from "@/generated/prisma";
import { prisma } from "@/lib/prisma";
import {
  capturePayment,
  fetchOrder,
  fetchPayment,
  PRO_PRICE_PAISE,
  type RazorpaySubscription,
} from "@/lib/razorpay";

/** Pro credits are granted for 30 days from each successful payment. */
const CREDIT_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;
export const PRO_MONTHLY_CREDITS = 100;

const PAYING_STATUSES = new Set(["authenticated", "active", "pending"]);

/**
 * A subscription gives Pro while it is paying, and after cancellation until
 * the end of the period already paid for.
 */
export function isPro(sub: Pick<Subscription, "status" | "currentPeriodEnd"> | null) {
  if (!sub) return false;
  const periodOpen = !sub.currentPeriodEnd || sub.currentPeriodEnd.getTime() > Date.now();
  if (PAYING_STATUSES.has(sub.status)) return periodOpen;
  if (sub.status === "cancelled" || sub.status === "completed") {
    return !!sub.currentPeriodEnd && sub.currentPeriodEnd.getTime() > Date.now();
  }
  return false;
}

/** One-time 30-day passes are stored with their Razorpay order id. */
export function isPass(sub: Pick<Subscription, "razorpaySubscriptionId"> | null) {
  return !!sub && sub.razorpaySubscriptionId.startsWith("order_");
}

export async function getSubscription(userId: string) {
  return prisma.subscription.findUnique({ where: { userId } });
}

/**
 * Stores Razorpay's view of a subscription. When `paymentId` is a payment we
 * haven't seen, the user's credits are topped up to the Pro allowance.
 */
export async function syncSubscription(
  userId: string,
  sub: RazorpaySubscription,
  options: { paymentId?: string; cancelAtPeriodEnd?: boolean } = {}
) {
  const currentPeriodEnd = sub.current_end ? new Date(sub.current_end * 1000) : null;

  return prisma.$transaction(async (tx) => {
    const existing = await tx.subscription.findUnique({ where: { userId } });
    const newPayment =
      !!options.paymentId && options.paymentId !== existing?.lastPaymentId;

    const saved = await tx.subscription.upsert({
      where: { userId },
      create: {
        userId,
        razorpaySubscriptionId: sub.id,
        status: sub.status,
        currentPeriodEnd,
        cancelAtPeriodEnd: options.cancelAtPeriodEnd ?? false,
        lastPaymentId: options.paymentId ?? null,
      },
      update: {
        razorpaySubscriptionId: sub.id,
        status: sub.status,
        currentPeriodEnd,
        ...(options.cancelAtPeriodEnd !== undefined && {
          cancelAtPeriodEnd: options.cancelAtPeriodEnd,
        }),
        ...(newPayment && { lastPaymentId: options.paymentId }),
      },
    });

    if (newPayment && isPro(saved)) {
      const expire = new Date(Date.now() + CREDIT_WINDOW_MS);
      await tx.usage.upsert({
        where: { key: userId },
        create: { key: userId, points: PRO_MONTHLY_CREDITS, expire },
        update: { points: PRO_MONTHLY_CREDITS, expire },
      });
    }

    return saved;
  });
}

/**
 * Checks a one-time Pro payment with Razorpay itself (not the browser): the
 * order must be ours, for the Pro price, and the payment must be captured.
 * Returns the user the order was created for.
 */
export async function confirmPassPayment(orderId: string, paymentId: string) {
  const [order, payment] = await Promise.all([fetchOrder(orderId), fetchPayment(paymentId)]);

  const userId = order.notes?.userId;
  if (
    !userId ||
    order.notes?.kind !== "pro_pass" ||
    order.amount !== PRO_PRICE_PAISE ||
    payment.order_id !== orderId ||
    payment.amount !== PRO_PRICE_PAISE
  ) {
    throw new Error("This payment doesn't match a Vero Pro order.");
  }

  let status = payment.status;
  if (status === "authorized") {
    status = (await capturePayment(paymentId, payment.amount)).status;
  }
  if (status !== "captured") {
    throw new Error("The payment hasn't been completed.");
  }

  return userId;
}

/**
 * Grants 30 days of Pro for a confirmed payment. Buying again while a pass is
 * running adds 30 days to its end. Each payment is applied at most once.
 */
export async function activatePass(userId: string, orderId: string, paymentId: string) {
  try {
    return await applyPass(userId, orderId, paymentId);
  } catch (error) {
    // Two first-time activations raced to create the row; the retry sees the
    // winner's row and returns without applying the payment again.
    if ((error as { code?: string }).code === "P2002") {
      return applyPass(userId, orderId, paymentId);
    }
    throw error;
  }
}

function applyPass(userId: string, orderId: string, paymentId: string) {
  return prisma.$transaction(async (tx) => {
    const row = await tx.subscription.findUnique({ where: { userId } });
    if (row?.lastPaymentId === paymentId) return row;

    const now = Date.now();
    const runningPassEnd =
      row && isPass(row) && row.currentPeriodEnd && row.currentPeriodEnd.getTime() > now
        ? row.currentPeriodEnd.getTime()
        : now;
    const currentPeriodEnd = new Date(runningPassEnd + CREDIT_WINDOW_MS);
    const data = {
      razorpaySubscriptionId: orderId,
      status: "active",
      currentPeriodEnd,
      cancelAtPeriodEnd: true, // passes don't renew by themselves
      lastPaymentId: paymentId,
    };

    if (!row) {
      await tx.subscription.create({ data: { userId, ...data } });
    } else {
      // Conditional on lastPaymentId so a concurrent webhook + checkout
      // callback for the same payment can't both apply it.
      const { count } = await tx.subscription.updateMany({
        where: {
          userId,
          OR: [{ lastPaymentId: null }, { lastPaymentId: { not: paymentId } }],
        },
        data,
      });
      if (count === 0) return tx.subscription.findUnique({ where: { userId } });
    }

    const expire = new Date(now + CREDIT_WINDOW_MS);
    await tx.usage.upsert({
      where: { key: userId },
      create: { key: userId, points: PRO_MONTHLY_CREDITS, expire },
      update: { points: PRO_MONTHLY_CREDITS, expire },
    });

    return tx.subscription.findUnique({ where: { userId } });
  });
}
