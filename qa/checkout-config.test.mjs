import assert from "node:assert/strict";
import { test } from "node:test";
import { checkoutPrice, checkoutSiteUrl, checkoutMayGrant, stripeMode } from "../lib/stripe/checkout-config.ts";

const staging = { KOKOLEARN_ENV: "staging", STRIPE_SECRET_KEY: "sk_test_fixture",
  STRIPE_TEST_PREMIUM_MONTHLY_PRICE_ID: "price_test_fixture", NEXT_PUBLIC_SITE_URL: "https://kokolearn-staging.example.invalid" };
test("sandbox uses only the configured test price and rejects missing test prices", () => {
  assert.equal(checkoutPrice(staging, "premium", "monthly", "price_live_fixture"), "price_test_fixture");
  assert.throws(() => checkoutPrice(staging, "family", "annual", "price_live_fixture"), /sandbox price/);
  assert.equal(checkoutPrice(staging, "other", "monthly", "price_live_fixture"), undefined);
});
test("staging rejects live keys and production redirect origins", () => {
  assert.throws(() => stripeMode({ ...staging, STRIPE_SECRET_KEY: "sk_live_fixture" }), /test key/);
  assert.throws(() => checkoutSiteUrl({ ...staging, NEXT_PUBLIC_SITE_URL: "https://kokolearn.org" }, "https://kokolearn.org"), /isolated/);
  assert.equal(checkoutSiteUrl(staging, "https://kokolearn.org"), staging.NEXT_PUBLIC_SITE_URL);
});
test("production price and redirect remain available with live configuration", () => {
  const live = { STRIPE_SECRET_KEY: "sk_live_fixture", NEXT_PUBLIC_SITE_URL: "https://kokolearn.org" };
  assert.equal(checkoutPrice(live, "premium", "monthly", "price_live_fixture"), "price_live_fixture");
  assert.equal(checkoutSiteUrl(live, "https://kokolearn.org"), "https://kokolearn.org");
});
test("only settled, completed subscription checkout may grant access", () => {
  const complete = { mode: "subscription", status: "complete", payment_status: "paid", subscription: "sub_fixture" };
  assert.equal(checkoutMayGrant(complete), true);
  assert.equal(checkoutMayGrant({ ...complete, payment_status: "no_payment_required" }), true);
  for (const change of [{ payment_status: "unpaid" }, { status: "expired" }, { status: "open" }, { mode: "payment" }, { subscription: null }, { payment_status: undefined }]) {
    assert.equal(checkoutMayGrant({ ...complete, ...change }), false);
  }
});

test("test key cannot redirect a checkout to the production website", () => {
  const env = { STRIPE_SECRET_KEY: "sk_test_fixture", NEXT_PUBLIC_SITE_URL: "https://kokolearn.org" };
  assert.throws(() => checkoutSiteUrl(env, "https://kokolearn.org"), /production site/);
  assert.equal(checkoutSiteUrl({ STRIPE_SECRET_KEY: "sk_test_fixture" }, "https://kokolearn.org"), "http://localhost:3001");
});
