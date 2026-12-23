// ── Paid plans shown to parents ──
// Display details only. The amount charged comes from the Stripe price IDs in
// lib/stripe/server.ts, so change both places if a price changes.

export const PAID_PLANS = {
  premium: { name: "Premium", price: "£9.99", summary: "Unlimited lessons for 1 child" },
  family: { name: "Family", price: "£19.99", summary: "Unlimited lessons for up to 4 children" },
} as const;

export type PaidPlan = keyof typeof PAID_PLANS;

export function parsePlan(value: string | null | undefined): PaidPlan | null {
  return value === "premium" || value === "family" ? value : null;
}

export function subscribePath(plan: PaidPlan): string {
  return `/subscribe?plan=${plan}`;
}

/**
 * Returns a same-site path, or null. Stops ?redirect= being used to send
 * someone to another website after they sign in.
 */
export function safeInternalPath(value: string | null | undefined): string | null {
  if (!value || !value.startsWith("/")) return null;
  try {
    const base = "https://internal.invalid";
    const url = new URL(value, base);
    if (url.origin !== base || url.pathname.startsWith("//")) return null;
    return url.pathname + url.search + url.hash;
  } catch {
    return null;
  }
}
