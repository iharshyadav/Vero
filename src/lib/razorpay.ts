import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";

const API = "https://api.razorpay.com/v1";

export const PRO_PRICE_INR = 499;
export const PRO_PRICE_PAISE = PRO_PRICE_INR * 100;

/**
 * - "subscription": auto-renewing monthly plan (needs RAZORPAY_PLAN_ID, which
 *   needs Razorpay Subscriptions enabled on the account).
 * - "pass": one-time payment for 30 days of Pro, through the Orders API.
 * - "off": no keys configured.
 */
export type BillingMode = "subscription" | "pass" | "off";

export function billingMode(): BillingMode {
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) return "off";
  return process.env.RAZORPAY_PLAN_ID ? "subscription" : "pass";
}

export function razorpayConfigured() {
  return billingMode() !== "off";
}

function authHeader() {
  const id = process.env.RAZORPAY_KEY_ID;
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!id || !secret) throw new Error("Razorpay keys are not configured");
  return "Basic " + Buffer.from(`${id}:${secret}`).toString("base64");
}

async function request<T>(path: string, init?: { method?: string; body?: unknown }) {
  const res = await fetch(`${API}${path}`, {
    method: init?.method ?? "GET",
    headers: { Authorization: authHeader(), "Content-Type": "application/json" },
    body: init?.body ? JSON.stringify(init.body) : undefined,
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = data?.error?.description ?? `Razorpay request failed (${res.status})`;
    throw new Error(message);
  }
  return data as T;
}

/** The subset of Razorpay's subscription entity this app uses. */
export interface RazorpaySubscription {
  id: string;
  status:
    | "created"
    | "authenticated"
    | "active"
    | "pending"
    | "halted"
    | "cancelled"
    | "completed"
    | "expired"
    | "paused";
  current_end: number | null; // unix seconds
  ended_at: number | null;
  notes?: Record<string, string>;
}

export function createSubscription(userId: string) {
  return request<RazorpaySubscription>("/subscriptions", {
    method: "POST",
    body: {
      plan_id: process.env.RAZORPAY_PLAN_ID,
      total_count: 120, // up to 10 years of monthly renewals
      customer_notify: 1,
      notes: { userId },
    },
  });
}

export function fetchSubscription(id: string) {
  return request<RazorpaySubscription>(`/subscriptions/${id}`);
}

export function cancelSubscription(id: string, atCycleEnd: boolean) {
  return request<RazorpaySubscription>(`/subscriptions/${id}/cancel`, {
    method: "POST",
    body: { cancel_at_cycle_end: atCycleEnd ? 1 : 0 },
  });
}

export interface RazorpayOrder {
  id: string;
  amount: number;
  currency: string;
  status: "created" | "attempted" | "paid";
  notes?: Record<string, string>;
}

export interface RazorpayPayment {
  id: string;
  order_id: string | null;
  amount: number;
  currency: string;
  status: "created" | "authorized" | "captured" | "refunded" | "failed";
}

export function createPassOrder(userId: string) {
  return request<RazorpayOrder>("/orders", {
    method: "POST",
    body: {
      amount: PRO_PRICE_PAISE,
      currency: "INR",
      receipt: `pro_${Date.now().toString(36)}`,
      notes: { userId, kind: "pro_pass" },
    },
  });
}

export function fetchOrder(id: string) {
  return request<RazorpayOrder>(`/orders/${id}`);
}

export function fetchPayment(id: string) {
  return request<RazorpayPayment>(`/payments/${id}`);
}

/** Captures an authorized payment (accounts without auto-capture). */
export function capturePayment(id: string, amount: number) {
  return request<RazorpayPayment>(`/payments/${id}/capture`, {
    method: "POST",
    body: { amount, currency: "INR" },
  });
}

function safeEqualHex(a: string, b: string) {
  const ab = Buffer.from(a, "utf8");
  const bb = Buffer.from(b, "utf8");
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

/** Signature returned to Checkout's handler for a subscription payment. */
export function verifyCheckoutSignature(params: {
  paymentId: string;
  subscriptionId: string;
  signature: string;
}) {
  const expected = createHmac("sha256", process.env.RAZORPAY_KEY_SECRET ?? "")
    .update(`${params.paymentId}|${params.subscriptionId}`)
    .digest("hex");
  return safeEqualHex(expected, params.signature);
}

/** Signature returned to Checkout's handler for an order payment. */
export function verifyOrderSignature(params: {
  orderId: string;
  paymentId: string;
  signature: string;
}) {
  const expected = createHmac("sha256", process.env.RAZORPAY_KEY_SECRET ?? "")
    .update(`${params.orderId}|${params.paymentId}`)
    .digest("hex");
  return safeEqualHex(expected, params.signature);
}

/** X-Razorpay-Signature on webhooks: HMAC-SHA256 of the raw body. */
export function verifyWebhookSignature(rawBody: string, signature: string) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) return false;
  const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
  return safeEqualHex(expected, signature);
}
