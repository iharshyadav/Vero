import { NextResponse } from "next/server";

import { activatePass, confirmPassPayment, syncSubscription } from "@/lib/billing";
import { prisma } from "@/lib/prisma";
import { verifyWebhookSignature, type RazorpaySubscription } from "@/lib/razorpay";

export const runtime = "nodejs";

interface WebhookEvent {
  event: string;
  payload: {
    subscription?: { entity: RazorpaySubscription };
    payment?: { entity: { id: string; order_id: string | null } };
  };
}

/**
 * Razorpay webhook: Dashboard → Webhooks → https://<domain>/api/webhooks/razorpay
 * Events: payment.captured (30-day passes) and subscription.* (auto-renewing).
 * It makes upgrades stick even if the buyer closes the tab before Checkout returns.
 */
export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-razorpay-signature") ?? "";

  if (!verifyWebhookSignature(rawBody, signature)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  const event = JSON.parse(rawBody) as WebhookEvent;

  if (event.event === "payment.captured") {
    const payment = event.payload.payment?.entity;
    if (!payment?.order_id) return NextResponse.json({ ignored: true });
    try {
      // Re-checked against Razorpay; throws for orders that aren't Pro passes.
      const userId = await confirmPassPayment(payment.order_id, payment.id);
      await activatePass(userId, payment.order_id, payment.id);
    } catch {
      return NextResponse.json({ ignored: true });
    }
    return NextResponse.json({ ok: true });
  }

  const sub = event.payload.subscription?.entity;
  if (!event.event.startsWith("subscription.") || !sub) {
    return NextResponse.json({ ignored: true });
  }

  const row = await prisma.subscription.findUnique({
    where: { razorpaySubscriptionId: sub.id },
  });
  const userId = row?.userId ?? sub.notes?.userId;
  if (!userId) return NextResponse.json({ ignored: true });

  // Ignore events for an older subscription the user has since replaced.
  const current = row ?? (await prisma.subscription.findUnique({ where: { userId } }));
  if (current && current.razorpaySubscriptionId !== sub.id) {
    return NextResponse.json({ ignored: true });
  }

  await syncSubscription(userId, sub, {
    paymentId: event.payload.payment?.entity.id,
    ...(event.event === "subscription.cancelled" && { cancelAtPeriodEnd: true }),
  });

  return NextResponse.json({ ok: true });
}
