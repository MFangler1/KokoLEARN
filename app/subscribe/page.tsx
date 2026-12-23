"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { PAID_PLANS, parsePlan } from "@/lib/plans";

export default function SubscribePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-gray-50">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      }
    >
      <SubscribeContent />
    </Suspense>
  );
}

function SubscribeContent() {
  const planId = parsePlan(useSearchParams().get("plan"));
  const plan = planId ? PAID_PLANS[planId] : null;
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const startCheckout = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: planId, interval: "monthly" }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        throw new Error("Please sign in again, then choose your plan from the pricing page.");
      }
      if (res.status === 409 && data.error) throw new Error(data.error);
      if (!res.ok || !data.url) {
        throw new Error("We couldn't open the payment page. You haven't been charged. Please try again.");
      }
      window.location.href = data.url;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-primary-50 via-white to-secondary-50 px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm">
        <Link href="/" className="inline-block">
          <Image src="/images/kokolearn-logo.png" alt="KokoLearn.org home" width={80} height={80} className="object-contain" />
        </Link>
        {plan ? (
          <>
            <h1 className="mt-4 text-2xl font-bold text-gray-900">Confirm your {plan.name} plan</h1>
            <p className="mt-4 text-4xl font-extrabold text-gray-900">
              {plan.price} <span className="text-sm font-normal text-gray-600">per month</span>
            </p>
            <p className="mt-2 text-sm text-gray-600">{plan.summary}</p>
            <p className="mt-4 text-sm text-gray-600">
              Your subscription renews every month until you cancel. You can ask for a full refund within 14 days. See our{" "}
              <Link href="/legal/refund" className="underline hover:text-primary-800">Refund Policy</Link>.
            </p>
            {error && (
              <p role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
            )}
            <button
              type="button"
              onClick={startCheckout}
              disabled={loading}
              className="mt-6 w-full rounded-xl bg-primary-800 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-900 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Opening secure payment…" : "Continue to secure payment"}
            </button>
            <Link href="/dashboard" className="mt-4 inline-block py-2 text-sm text-gray-600 underline hover:text-primary-800">
              Not now, go to my dashboard
            </Link>
          </>
        ) : (
          <>
            <h1 className="mt-4 text-2xl font-bold text-gray-900">Choose a plan</h1>
            <p className="mt-2 text-sm text-gray-600">Pick Premium or Family to continue.</p>
            <Link href="/pricing" className="mt-6 inline-block rounded-xl bg-primary-800 px-6 py-3 text-sm font-semibold text-white hover:bg-primary-900">
              See plans
            </Link>
          </>
        )}
      </div>
    </main>
  );
}
