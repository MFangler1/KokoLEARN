// ── See, cancel or keep a paid plan ──
// Cancelling stops the next payment. Access carries on until the paid period ends.

import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import type Stripe from "stripe";
import { initAuth } from "@/lib/auth/server";
import { getDb } from "@/lib/db";
import { reportAddons, subscriptions } from "@/lib/db/schema";
import { planCancelledEmail } from "@/lib/email/templates";
import { sendEmail } from "@/lib/email/send";
import { canManage, describePlan, ownsSubscription } from "@/lib/stripe/manage-plan";
import { getStripe } from "@/lib/stripe/server";

async function signedInUser(req: Request) {
  const auth = await initAuth();
  return (await auth.api.getSession({ headers: new Headers(req.headers) }))?.user ?? null;
}

async function recordedIds(userId: string): Promise<Set<string>> {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const [plans, addons] = await Promise.all([
    db.select({ id: subscriptions.stripeSubscriptionId }).from(subscriptions).where(eq(subscriptions.userId, userId)).all(),
    db.select({ id: reportAddons.stripeSubscriptionId }).from(reportAddons).where(eq(reportAddons.userId, userId)).all(),
  ]);
  return new Set([...plans, ...addons].flatMap((row) => (row.id ? [row.id] : [])));
}

async function withName(stripe: Stripe, subscription: Stripe.Subscription) {
  const product = subscription.items.data[0]?.price.product;
  const details = typeof product === "string" ? await stripe.products.retrieve(product) : product;
  return describePlan(subscription, details && "name" in details ? details.name : "KokoLearn plan");
}

export async function GET(req: Request) {
  try {
    const user = await signedInUser(req);
    if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

    const stripe = getStripe();
    const recorded = await recordedIds(user.id);
    const found = new Map<string, Stripe.Subscription>();
    for (const id of recorded) {
      try {
        found.set(id, await stripe.subscriptions.retrieve(id));
      } catch (err) {
        // Gone from Stripe: nothing left to cancel. Anything else is a real failure.
        if ((err as { code?: string }).code !== "resource_missing") throw err;
      }
    }
    // Add-ons are bought separately, so Stripe can hold them under other customer records.
    const customers = await stripe.customers.list({ email: user.email, limit: 100 });
    for (const customer of customers.data) {
      const list = await stripe.subscriptions.list({ customer: customer.id, limit: 100 });
      for (const subscription of list.data) {
        if (ownsSubscription(subscription, user.id, recorded)) found.set(subscription.id, subscription);
      }
    }

    const current = [...found.values()].filter((s) => canManage(s.status));
    return NextResponse.json({ plans: await Promise.all(current.map((s) => withName(stripe, s))) });
  } catch (err) {
    console.error("Plan list error:", err);
    return NextResponse.json({ error: "Could not load your plan" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await signedInUser(req);
    if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

    const body = await req.json().catch(() => null);
    const id = body?.id;
    const action = body?.action;
    if (typeof id !== "string" || !/^sub_[A-Za-z0-9]+$/.test(id) || (action !== "cancel" && action !== "keep")) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    const stripe = getStripe();
    const existing = await stripe.subscriptions.retrieve(id).catch((err) => {
      if (err?.code === "resource_missing") return null;
      throw err;
    });
    if (!existing || !ownsSubscription(existing, user.id, await recordedIds(user.id)) || !canManage(existing.status)) {
      return NextResponse.json({ error: "Plan not found" }, { status: 404 });
    }

    const cancelling = action === "cancel";
    if (existing.cancel_at_period_end === cancelling) {
      return NextResponse.json({ plan: await withName(stripe, existing) });
    }
    const plan = await withName(stripe, await stripe.subscriptions.update(id, { cancel_at_period_end: cancelling }));

    if (cancelling) {
      // The plan is already cancelled, so a failed email must not look like a failed cancellation.
      try {
        await sendEmail({ to: user.email, ...planCancelledEmail({ plan: plan.name, periodEnd: plan.periodEnd }) });
      } catch (err) {
        console.error("Cancellation email failed:", err);
      }
    }
    return NextResponse.json({ plan });
  } catch (err) {
    console.error("Plan change error:", err);
    return NextResponse.json({ error: "Could not change your plan" }, { status: 500 });
  }
}
