"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Loader2 } from "lucide-react";

type State = { kind: "checking" } | { kind: "active"; plan: string } | { kind: "pending" };

export default function PaymentDonePage() {
  return (
    <Suspense fallback={null}>
      <PaymentDone />
    </Suspense>
  );
}

function PaymentDone() {
  const sessionId = useSearchParams().get("session_id");
  const [state, setState] = useState<State>({ kind: "checking" });

  useEffect(() => {
    let stopped = false;
    async function check() {
      for (let attempt = 0; attempt < 3 && !stopped; attempt++) {
        if (attempt) await new Promise((resolve) => setTimeout(resolve, 2000));
        try {
          const res = await fetch("/api/checkout/confirm", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ sessionId }),
          });
          const data = await res.json();
          if (stopped) return;
          if (data.active) return setState({ kind: "active", plan: data.plan });
          if (res.status >= 400 && res.status < 500) break;
        } catch {
          // Try again.
        }
      }
      if (!stopped) setState({ kind: "pending" });
    }
    check();
    return () => {
      stopped = true;
    };
  }, [sessionId]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm" aria-live="polite">
        {state.kind === "checking" && (
          <>
            <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" aria-hidden="true" />
            <h1 className="mt-4 text-2xl font-bold text-gray-900">Checking your payment…</h1>
          </>
        )}
        {state.kind === "active" && (
          <>
            <h1 className="text-2xl font-bold text-gray-900">Thank you. Your {state.plan} plan is ready.</h1>
            <p className="mt-2 text-sm text-gray-600">You can start unlimited lessons now.</p>
          </>
        )}
        {state.kind === "pending" && (
          <>
            <h1 className="text-2xl font-bold text-gray-900">We couldn&apos;t confirm your payment yet</h1>
            <p className="mt-2 text-sm text-gray-600">
              Please don&apos;t pay again. Refresh this page in a few minutes, or email{" "}
              <a href="mailto:support@kokolearn.org" className="underline">support@kokolearn.org</a>{" "}
              and we&apos;ll check it for you.
            </p>
          </>
        )}
        {state.kind !== "checking" && (
          <Link href="/dashboard" className="mt-6 inline-block rounded-xl bg-primary-800 px-6 py-3 text-sm font-semibold text-white hover:bg-primary-900">
            Go to my dashboard
          </Link>
        )}
      </div>
    </main>
  );
}
