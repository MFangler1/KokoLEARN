// TEMPORARY, test site only. Opens one sandbox payment page with the same code
// parents use, then never runs again. Takes no input. Not for merging.
import { NextResponse } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { checkoutPrice, checkoutSiteUrl } from "@/lib/stripe/checkout-config";
import { planCheckout } from "@/lib/stripe/plan-checkout";
import { getStripe } from "@/lib/stripe/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const { env } = await getCloudflareContext({ async: true });
  const e = env as unknown as { KOKOLEARN_ENV?: string; KV?: { get(k: string): Promise<string | null>; put(k: string, v: string, o?: object): Promise<void> } };
  if (e.KOKOLEARN_ENV !== "staging" || !e.KV) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const saved = await e.KV.get("pay-check-1");
  if (saved) return NextResponse.json(JSON.parse(saved));
  let out: Record<string, unknown>;
  try {
    const stripe = getStripe();
    const siteUrl = checkoutSiteUrl(process.env, "https://kokolearn.org");
    const prices: Record<string, unknown> = {};
    for (const plan of ["premium", "family"]) {
      const price = await stripe.prices.retrieve(checkoutPrice(process.env, plan, "monthly", undefined)!);
      prices[plan] = [price.unit_amount, price.currency, price.livemode, price.active];
    }
    const s = await stripe.checkout.sessions.create(
      planCheckout({ plan: "premium", priceId: checkoutPrice(process.env, "premium", "monthly", undefined)!, siteUrl, userId: "payment-page-check", email: "check@example.com" })
    );
    out = { ok: true, prices, livemode: s.livemode, url: s.url, success: s.success_url };
  } catch (err) {
    out = { ok: false, error: String(err).slice(0, 300) };
  }
  await e.KV.put("pay-check-1", JSON.stringify(out), { expirationTtl: 3600 });
  return NextResponse.json(out);
}
