import type Stripe from "stripe";

export interface ManagedPlan {
  id: string;
  name: string;
  /** In pence. */
  amount: number;
  currency: string;
  interval: string;
  /** Set when it will end instead of renewing. */
  ending: boolean;
  /** Next renewal, or the last day of access when ending. */
  periodEnd: number | null;
}

const LIVE_STATUSES = ["active", "trialing", "past_due", "unpaid", "paused"];

/**
 * A subscription belongs to this parent if we recorded it for them, or if it was
 * bought from their account. A matching email is not enough: the same Stripe
 * account may sell other things.
 */
export function ownsSubscription(
  subscription: { id: string; metadata?: Record<string, string> | null },
  userId: string,
  recordedIds: ReadonlySet<string>
): boolean {
  return recordedIds.has(subscription.id) || subscription.metadata?.user_id === userId;
}

export function canManage(status: string): boolean {
  return LIVE_STATUSES.includes(status);
}

export function describePlan(subscription: Stripe.Subscription, productName: string): ManagedPlan {
  const item = subscription.items.data[0];
  return {
    id: subscription.id,
    name: productName,
    amount: item?.price.unit_amount ?? 0,
    currency: item?.price.currency ?? "gbp",
    interval: item?.price.recurring?.interval ?? "month",
    ending: subscription.cancel_at_period_end || subscription.cancel_at !== null,
    periodEnd: subscription.cancel_at ?? item?.current_period_end ?? null,
  };
}
