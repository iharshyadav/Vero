// Creates the "Vero Pro" monthly plan (₹499) in Razorpay and prints its id.
// Run once per Razorpay mode (test / live):
//   node --env-file=.env scripts/create-razorpay-plan.mjs
// then put the printed id in RAZORPAY_PLAN_ID.

const { RAZORPAY_KEY_ID: id, RAZORPAY_KEY_SECRET: secret } = process.env;
if (!id || !secret) {
  console.error("Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in .env first.");
  process.exit(1);
}

const res = await fetch("https://api.razorpay.com/v1/plans", {
  method: "POST",
  headers: {
    Authorization: "Basic " + Buffer.from(`${id}:${secret}`).toString("base64"),
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    period: "monthly",
    interval: 1,
    item: {
      name: "Vero Pro",
      amount: 49900, // paise
      currency: "INR",
      description: "100 Vero credits every month",
    },
  }),
});

const data = await res.json();
if (!res.ok) {
  console.error("Razorpay error:", data?.error?.description ?? res.status);
  process.exit(1);
}
console.log(`Created plan in ${id.startsWith("rzp_live") ? "LIVE" : "TEST"} mode.`);
console.log(`RAZORPAY_PLAN_ID=${data.id}`);
