"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";

export default function AccessPage() {
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setChecking(true);
    try {
      const res = await fetch("/api/access/redeem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, next: new URLSearchParams(window.location.search).get("next") ?? "" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        setError(data?.error || "Access denied.");
        return;
      }
      window.location.assign(data.redirect || "/");
    } catch {
      setError("We couldn't check that code. Please try again.");
    } finally {
      setChecking(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-8 shadow-sm">
        <div className="text-center">
          <Link href="/">
            <Image src="/images/kokolearn-brand-logo.png" alt="KokoLearn.org" width={96} height={96} className="mx-auto object-contain" />
          </Link>
          <h1 className="mt-4 text-2xl font-bold text-gray-900">Access code</h1>
          <p className="mt-2 text-sm text-gray-600">
            Enter the code the admin issued to you. Staff codes open the staff area; demo codes open the demo.
          </p>
        </div>
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <label className="block text-sm font-medium text-gray-700" htmlFor="code">Access code</label>
          <input
            id="code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="XXXX-XXXX-XXXX"
            autoComplete="one-time-code"
            className="block w-full rounded-lg border border-gray-200 px-4 py-3 text-center font-mono text-lg uppercase tracking-widest placeholder:text-gray-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
          <button
            type="submit"
            disabled={checking || code.replace(/[^A-Za-z0-9]/g, "").length < 6}
            className="w-full rounded-xl bg-primary-800 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-900 disabled:opacity-50"
          >
            {checking ? "Checking..." : "Continue"}
          </button>
        </form>
        <p className="mt-6 text-center text-xs text-gray-600">
          Staff and demo codes expire. The admin can revoke a code at any time.
        </p>
      </div>
    </main>
  );
}
