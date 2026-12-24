// Keep sandbox and live Stripe objects separate. Never fall back to a live price in test mode.
type Environment = Record<string, string | undefined>;
export type StripeMode = "test" | "live";
export function stripeMode(env: Environment): StripeMode {
  const key = env.STRIPE_SECRET_KEY ?? "";
  const mode = /^(sk|rk)_test_/.test(key) ? "test" : /^(sk|rk)_live_/.test(key) ? "live" : null;
  if (!mode) throw new Error("Stripe secret key is missing or invalid");
  if (env.KOKOLEARN_ENV === "staging" && mode !== "test") throw new Error("Staging requires a Stripe test key");
  return mode;
}

export function checkoutPrice(env: Environment, plan: string, interval: string, livePrice: string | undefined) {
  if (!["premium", "family"].includes(plan) || !["monthly", "annual"].includes(interval)) return undefined;
  if (stripeMode(env) === "live") return livePrice;
  const value = env[`STRIPE_TEST_${plan.toUpperCase()}_${interval.toUpperCase()}_PRICE_ID`];
  if (!value?.startsWith("price_")) throw new Error("Stripe sandbox price is not configured");
  return value;
}

export function checkoutSiteUrl(env: Environment, fallback: string) {
  const mode = stripeMode(env);
  const value = env.NEXT_PUBLIC_SITE_URL || (mode === "test" ? "http://localhost:3001" : fallback);
  if (mode === "test" && env.KOKOLEARN_ENV !== "staging") {
    const url = new URL(value);
    if (!["localhost", "127.0.0.1"].includes(url.hostname) &&
        !(url.protocol === "https:" && url.hostname.startsWith("kokolearn-staging.") &&
          !url.hostname.endsWith(".kokolearn.org"))) {
      throw new Error("Test checkout cannot return to a production site");
    }
  }
  if (env.KOKOLEARN_ENV === "staging") {
    const url = new URL(value);
    if (url.protocol !== "https:" || !url.hostname.startsWith("kokolearn-staging.") ||
        url.hostname.endsWith(".kokolearn.org") || url.username || url.password ||
        url.pathname !== "/" || url.search || url.hash) {
      throw new Error("Staging checkout requires the isolated HTTPS site URL");
    }
    return url.origin;
  }
  return value.replace(/\/$/, "");
}

export function checkoutMayGrant(session: { mode?: unknown; status?: unknown; payment_status?: unknown; subscription?: unknown }) {
  return session.mode === "subscription" && session.status === "complete" &&
    (session.payment_status === "paid" || session.payment_status === "no_payment_required") &&
    typeof session.subscription === "string" && session.subscription.startsWith("sub_");
}
