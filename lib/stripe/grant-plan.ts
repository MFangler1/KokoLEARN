import { eq } from "drizzle-orm";
import type { getDb } from "@/lib/db";
import { subscriptions } from "@/lib/db/schema";

type Db = NonNullable<Awaited<ReturnType<typeof getDb>>>;

/**
 * Records a paid plan. The Stripe webhook and the page parents return to after
 * paying can both call this, in either order. The Stripe subscription ID is the
 * row ID, so two calls at once can't create two rows.
 */
export async function grantPlan(
  db: Db,
  userId: string,
  plan: string,
  checkout: { subscription: unknown; customer: unknown }
) {
  const now = new Date();
  const subscriptionId = typeof checkout.subscription === "string" ? checkout.subscription : null;
  const customerId = typeof checkout.customer === "string" ? checkout.customer : null;
  const existing = await db.select().from(subscriptions).where(eq(subscriptions.userId, userId)).get();

  if (existing) {
    await db
      .update(subscriptions)
      .set({
        plan,
        status: "active",
        stripeSubscriptionId: subscriptionId ?? existing.stripeSubscriptionId,
        stripeCustomerId: customerId ?? existing.stripeCustomerId,
        updatedAt: now,
      })
      .where(eq(subscriptions.userId, userId));
    return;
  }

  await db
    .insert(subscriptions)
    .values({
      id: subscriptionId ?? crypto.randomUUID(),
      userId,
      plan,
      status: "active",
      stripeSubscriptionId: subscriptionId,
      stripeCustomerId: customerId,
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoNothing();
}
