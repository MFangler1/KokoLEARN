"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2 } from "lucide-react";
import type { ManagedPlan } from "@/lib/stripe/manage-plan";

const money = (plan: ManagedPlan) =>
  new Intl.NumberFormat("en-GB", { style: "currency", currency: plan.currency }).format(plan.amount / 100);

const date = (seconds: number | null) =>
  seconds
    ? new Date(seconds * 1000).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/London" })
    : "the end of the period you've paid for";

export default function PlanPage() {
  const [plans, setPlans] = useState<ManagedPlan[] | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      const res = await fetch("/api/subscription/manage");
      if (!res.ok) throw new Error();
      setPlans((await res.json()).plans);
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-10">
      <div className="mx-auto max-w-xl">
        <Link href="/dashboard" className="inline-flex items-center gap-1.5 py-2 text-sm font-medium text-gray-700 hover:text-primary-800">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to dashboard
        </Link>
        <h1 className="mt-4 text-3xl font-bold text-gray-900">My plan</h1>

        <div aria-live="polite" className="mt-6 space-y-4">
          {!plans && !failed && (
            <p className="flex items-center gap-2 text-gray-600">
              <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> Loading your plan…
            </p>
          )}
          {failed && (
            <div className="rounded-2xl border border-gray-200 bg-white p-6">
              <p className="text-gray-700">
                We couldn&apos;t load your plan. To cancel by email, write to{" "}
                <a href="mailto:support@kokolearn.org" className="underline">support@kokolearn.org</a>.
              </p>
              <button type="button" onClick={load} className="mt-4 rounded-xl bg-primary-800 px-5 py-3 text-sm font-semibold text-white hover:bg-primary-900">
                Try again
              </button>
            </div>
          )}
          {plans?.length === 0 && (
            <div className="rounded-2xl border border-gray-200 bg-white p-6">
              <p className="text-gray-700">You don&apos;t have a paid plan, so there is nothing to cancel.</p>
              <Link href="/pricing" className="mt-4 inline-block py-2 text-sm font-medium underline">See plans</Link>
            </div>
          )}
          {plans?.map((plan) => (
            <PlanCard
              key={plan.id}
              plan={plan}
              onChange={(next) => setPlans((all) => all?.map((p) => (p.id === next.id ? next : p)) ?? null)}
            />
          ))}
        </div>

        {plans && plans.length > 0 && (
          <p className="mt-6 text-sm text-gray-600">
            Bought it in the last 14 days? You can also ask for a full refund. See our{" "}
            <Link href="/legal/refund" className="underline">Refund Policy</Link>.
          </p>
        )}
      </div>
    </main>
  );
}

function PlanCard({ plan, onChange }: { plan: ManagedPlan; onChange: (plan: ManagedPlan) => void }) {
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  async function change(action: "cancel" | "keep") {
    setBusy(true);
    setError(false);
    try {
      const res = await fetch("/api/subscription/manage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: plan.id, action }),
      });
      if (!res.ok) throw new Error();
      onChange((await res.json()).plan);
      setAsking(false);
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  const secondary = "rounded-xl border border-gray-300 px-5 py-3 text-sm font-semibold text-gray-800 hover:bg-gray-50 disabled:opacity-60";

  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
      <h2 className="text-xl font-bold text-gray-900">{plan.name}</h2>
      <p className="mt-1 text-gray-700">{money(plan)} a {plan.interval}</p>

      {plan.ending ? (
        <>
          <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <strong>Your plan is cancelled.</strong> You can use it until {date(plan.periodEnd)}. You won&apos;t be charged again.
          </p>
          <button type="button" disabled={busy} onClick={() => change("keep")} className={`mt-4 ${secondary}`}>
            {busy ? "Saving…" : "Keep my plan after all"}
          </button>
        </>
      ) : asking ? (
        <>
          <p className="mt-4 text-sm text-gray-700">
            If you cancel, you can use your plan until {date(plan.periodEnd)}. You won&apos;t be charged again.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              disabled={busy}
              onClick={() => change("cancel")}
              className="rounded-xl bg-red-700 px-5 py-3 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-60"
            >
              {busy ? "Cancelling…" : "Yes, cancel my plan"}
            </button>
            <button type="button" disabled={busy} onClick={() => setAsking(false)} className={secondary}>
              Go back
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="mt-4 text-sm text-gray-700">Next payment: {date(plan.periodEnd)}</p>
          <button type="button" onClick={() => setAsking(true)} className={`mt-4 ${secondary}`}>
            Cancel my plan
          </button>
        </>
      )}

      {error && (
        <p role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          That didn&apos;t work, and your plan hasn&apos;t changed. Try again, or email{" "}
          <a href="mailto:support@kokolearn.org" className="underline">support@kokolearn.org</a>.
        </p>
      )}
    </section>
  );
}
