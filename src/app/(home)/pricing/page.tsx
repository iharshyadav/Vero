import type { Metadata } from "next";
import { CheckIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import { billingMode, PRO_PRICE_INR } from "@/lib/razorpay";
import { FREE_CREDITS, PRO_CREDITS } from "@/lib/usage";

import { FreePlanAction, ProPlanAction } from "./plan-actions";

export const metadata: Metadata = {
  title: "Pricing",
  description: "Start free with Vero. Upgrade to Pro when you need more builds.",
};

// Reads the billing mode from env at request time.
export const dynamic = "force-dynamic";

const IS_PASS = () => billingMode() !== "subscription";

const plans = () => [
  {
    name: "Free",
    price: "₹0",
    cadence: "forever",
    blurb: "For trying ideas and small projects.",
    credits: FREE_CREDITS,
    features: [
      "Live preview for every build",
      "Full source code for every file",
      "Version history in each project",
    ],
    featured: false,
  },
  {
    name: "Pro",
    price: `₹${PRO_PRICE_INR}`,
    cadence: IS_PASS() ? "for 30 days" : "per month",
    blurb: "For people building something real, every week.",
    credits: PRO_CREDITS,
    features: [
      "Everything in Free",
      `${PRO_CREDITS / FREE_CREDITS}× the monthly builds`,
    ],
    featured: true,
  },
];

const faq = () => [
  {
    q: "What is a credit?",
    a: "One credit is one prompt: the first description that creates a project, or any follow-up asking for a change. Builds that fail are refunded automatically.",
  },
  {
    q: "When do credits reset?",
    a: "Thirty days after you spend your first credit, your allowance refills. Unused credits don't carry over.",
  },
  {
    q: "How does Pro billing work?",
    a: IS_PASS()
      ? `Pro is a one-time ₹${PRO_PRICE_INR} payment through Razorpay (card, UPI or netbanking) for 30 days and 100 credits. It doesn't renew by itself; add another 30 days from this page whenever you like, and the extra days start when your current ones end.`
      : `Pro is ₹${PRO_PRICE_INR} a month, paid through Razorpay by card or UPI AutoPay. Your 100 credits refill with each payment. Cancel anytime from this page; Pro stays on until the end of the month you've paid for.`,
  },
  {
    q: "Can I keep the code?",
    a: "Yes. Every file is shown in the Code tab and can be copied into your own repository.",
  },
  {
    q: "How long do previews stay live?",
    a: "A preview stays up for 30 minutes after it was last used. If one has gone to sleep, restart it from the project; that doesn't use a credit.",
  },
];

export default function PricingPage() {
  return (
    <>
      <section className="blueprint-grid border-b">
        <div className="mx-auto w-full max-w-6xl px-5 pb-16 pt-14 sm:px-8 sm:pt-20">
          <h1 className="font-display text-4xl font-semibold tracking-[-0.04em] sm:text-6xl">
            Pricing
          </h1>
          <p className="mt-4 max-w-xl text-lg text-muted-foreground">
            Start with {FREE_CREDITS} builds a month for free. Move to Pro when you need
            more.
          </p>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-5 py-14 sm:px-8">
        <div className="grid gap-6 md:grid-cols-2">
            {plans().map((plan) => (
              <div
                key={plan.name}
                className={cn(
                  "flex flex-col rounded-2xl border bg-sheet p-7",
                  plan.featured && "border-cobalt ring-1 ring-cobalt"
                )}
              >
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-2xl font-semibold tracking-tight">
                    {plan.name}
                  </h2>
                  {plan.featured && (
                    <span className="rounded-full bg-cobalt-soft px-2.5 py-0.5 text-xs font-medium text-cobalt">
                      {IS_PASS() ? "No auto-renewal" : "Cancel anytime"}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-sm text-muted-foreground">{plan.blurb}</p>
                <p className="mt-6 flex items-baseline gap-2">
                  <span className="font-display text-5xl font-semibold tracking-tight">
                    {plan.price}
                  </span>
                  <span className="text-sm text-muted-foreground">{plan.cadence}</span>
                </p>
                <p className="mt-6 border-t pt-6 font-medium">
                  {plan.credits} credits a month
                </p>
                <ul className="mt-4 space-y-3 text-sm">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex gap-2.5">
                      <CheckIcon className="mt-0.5 size-4 shrink-0 text-cobalt" />
                      {feature}
                    </li>
                  ))}
                </ul>
                <div className="mt-8 pt-2 md:mt-auto">
                  {plan.featured ? <ProPlanAction /> : <FreePlanAction />}
                </div>
              </div>
            ))}
        </div>
      </section>

      <section className="border-t bg-sheet">
        <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-16 sm:px-8 lg:grid-cols-[1fr_2fr]">
          <h2 className="font-display text-3xl font-semibold tracking-[-0.03em]">
            Questions
          </h2>
          <dl className="divide-y border-y">
            {faq().map((item) => (
              <div key={item.q} className="py-5">
                <dt className="font-medium">{item.q}</dt>
                <dd className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {item.a}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    </>
  );
}
