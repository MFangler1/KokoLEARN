// ── Payment confirmation ──
// Called when a parent returns from Stripe. Asks Stripe directly whether the
// payment went through, so access doesn't depend on the webhook arriving first.

import { NextResponse } from "next/server";
import { initAuth } from "@/lib/auth/server";
import { getDb } from "@/lib/db";
import { PAID_PLANS, parsePlan } from "@/lib/plans";
import { checkoutMayGrant } from "@/lib/stripe/checkout-config";
import { grantPlan } from "@/lib/stripe/grant-plan";
import { getStripe } from "@/lib/stripe/server";

export async function POST(req: Request) {
  try {
    const auth = await initAuth();
    const session = await auth.api.getSession({ headers: new Headers(req.headers) });
    if (!session?.user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

    const body = await req.json().catch(() => null);
    const id = body?.sessionId;
    if (typeof id !== "string" || !/^cs_(test|live)_[A-Za-z0-9]+$/.test(id)) {
      return NextResponse.json({ error: "Invalid payment reference" }, { status: 400 });
    }

    const stripe = getStripe();
    const checkout = await stripe.checkout.sessions.retrieve(id);
    const plan = parsePlan(checkout.metadata?.plan);
    // Only the parent who paid, and only for a plan (add-ons use the webhook).
    if (checkout.metadata?.user_id !== session.user.id || checkout.metadata?.addon || !plan) {
      return NextResponse.json({ error: "Payment not found" }, { status: 404 });
    }
    if (!checkoutMayGrant(checkout)) return NextResponse.json({ active: false });

    // An old link must not bring back a plan that has since been cancelled.
    const subscription = await stripe.subscriptions.retrieve(checkout.subscription as string);
    if (subscription.status !== "active" && subscription.status !== "trialing") {
      return NextResponse.json({ active: false });
    }

    const db = await getDb();
    if (!db) return NextResponse.json({ error: "Database unavailable" }, { status: 503 });
    await grantPlan(db, session.user.id, plan, checkout);
    return NextResponse.json({ active: true, plan: PAID_PLANS[plan].name });
  } catch (err) {
    console.error("Payment confirmation error:", err);
    return NextResponse.json({ error: "Could not check the payment" }, { status: 500 });
  }
}
