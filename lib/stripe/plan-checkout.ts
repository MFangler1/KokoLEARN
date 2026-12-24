import type Stripe from "stripe";

/** The payment page a parent sees when they buy a plan. */
export function planCheckout(options: {
  plan: string;
  priceId: string;
  siteUrl: string;
  userId: string;
  email: string;
}) {
  return {
    mode: "subscription",
    payment_method_types: ["card"],
    branding_settings: { display_name: "AiConsultancy.org.uk (Grimsby)" },
    line_items: [{ price: options.priceId, quantity: 1 }],
    customer_email: options.email,
    metadata: { user_id: options.userId, plan: options.plan },
    subscription_data: { metadata: { user_id: options.userId } },
    success_url: `${options.siteUrl}/subscribe/done?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${options.siteUrl}/pricing`,
  } satisfies Stripe.Checkout.SessionCreateParams;
}
