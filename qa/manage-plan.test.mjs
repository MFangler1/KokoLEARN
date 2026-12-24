import assert from "node:assert/strict";
import { test } from "node:test";
import { canManage, describePlan, ownsSubscription } from "../lib/stripe/manage-plan.ts";

const subscription = (change = {}) => ({
  id: "sub_1", metadata: {}, cancel_at_period_end: false, cancel_at: null,
  items: { data: [{ current_period_end: 1800746727, price: { unit_amount: 999, currency: "gbp", recurring: { interval: "month" } } }] },
  ...change,
});

test("a parent can only manage subscriptions that are theirs", () => {
  assert.equal(ownsSubscription(subscription(), "parent", new Set(["sub_1"])), true);
  assert.equal(ownsSubscription(subscription({ metadata: { user_id: "parent" } }), "parent", new Set()), true);
  assert.equal(ownsSubscription(subscription({ metadata: { user_id: "other" } }), "parent", new Set()), false);
  assert.equal(ownsSubscription(subscription(), "parent", new Set()), false);
});

test("shows the renewal date, or the last day once cancelled", () => {
  assert.deepEqual(describePlan(subscription(), "Premium"), {
    id: "sub_1", name: "Premium", amount: 999, currency: "gbp", interval: "month", ending: false, periodEnd: 1800746727,
  });
  assert.equal(describePlan(subscription({ cancel_at_period_end: true }), "Premium").ending, true);
});

test("a finished subscription can't be managed, one with a failed payment can", () => {
  assert.equal(canManage("canceled"), false);
  assert.equal(canManage("incomplete_expired"), false);
  assert.equal(canManage("past_due"), true);
});
