import "server-only";

import { TRPCError } from "@trpc/server";

import { getSubscription, isPro, PRO_MONTHLY_CREDITS } from "@/lib/billing";
import { prisma } from "@/lib/prisma";

export const FREE_CREDITS = 10;
export const PRO_CREDITS = PRO_MONTHLY_CREDITS;
export const CREDIT_WINDOW_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
export const GENERATION_COST = 1;

/** Pro comes from an active Razorpay subscription (see lib/billing.ts). */
export async function getPlan(userId: string): Promise<"free" | "pro"> {
  return isPro(await getSubscription(userId)) ? "pro" : "free";
}

function allowanceFor(plan: "free" | "pro") {
  return plan === "pro" ? PRO_CREDITS : FREE_CREDITS;
}

export interface UsageStatus {
  plan: "free" | "pro";
  remaining: number;
  total: number;
  resetsAt: Date | null;
}

export async function getUsageStatus(userId: string): Promise<UsageStatus> {
  const plan = await getPlan(userId);
  const total = allowanceFor(plan);
  const usage = await prisma.usage.findUnique({ where: { key: userId } });

  if (!usage || !usage.expire || usage.expire.getTime() <= Date.now()) {
    return { plan, remaining: total, total, resetsAt: null };
  }

  return {
    plan,
    remaining: Math.max(0, Math.min(usage.points, total)),
    total,
    resetsAt: usage.expire,
  };
}

/**
 * Atomically takes credits for one generation. Throws TOO_MANY_REQUESTS
 * when the user has none left in the current window.
 */
export async function consumeCredits(userId: string, cost = GENERATION_COST) {
  const plan = await getPlan(userId);
  const total = allowanceFor(plan);
  const now = new Date();

  return prisma.$transaction(async (tx) => {
    const usage = await tx.usage.findUnique({ where: { key: userId } });
    const windowOpen = usage?.expire && usage.expire.getTime() > now.getTime();

    const available = windowOpen ? Math.min(usage!.points, total) : total;
    const expire = windowOpen
      ? usage!.expire!
      : new Date(now.getTime() + CREDIT_WINDOW_MS);

    if (available < cost) {
      throw new TRPCError({
        code: "TOO_MANY_REQUESTS",
        message: "You've used all your credits for this month.",
      });
    }

    return tx.usage.upsert({
      where: { key: userId },
      create: { key: userId, points: available - cost, expire },
      update: { points: available - cost, expire },
    });
  });
}

/** Gives back credits for a generation that failed. Safe to call anywhere. */
export async function refundCredits(userId: string, cost = GENERATION_COST) {
  await prisma.usage.updateMany({
    where: { key: userId, expire: { gt: new Date() } },
    data: { points: { increment: cost } },
  });
}
