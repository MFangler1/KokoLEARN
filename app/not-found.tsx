import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Page not found — KokoLearn.org",
};

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-primary-50 via-white to-secondary-50 px-4 py-12 text-center">
      <Link href="/">
        <Image src="/images/kokolearn-brand-logo.png" alt="KokoLearn.org home" width={140} height={140} className="object-contain" />
      </Link>
      <h1 className="mt-6 text-3xl font-bold text-gray-900">We can&apos;t find that page</h1>
      <p className="mt-3 max-w-md text-gray-600">The link may be old or mistyped. These pages should help.</p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link href="/" className="rounded-xl bg-primary-800 px-6 py-3 text-sm font-semibold text-white hover:bg-primary-900">Go to the home page</Link>
        <Link href="/pricing" className="rounded-xl border border-gray-300 bg-white px-6 py-3 text-sm font-semibold text-gray-700 hover:text-primary-800">See pricing</Link>
        <Link href="/legal/faq" className="rounded-xl border border-gray-300 bg-white px-6 py-3 text-sm font-semibold text-gray-700 hover:text-primary-800">Read the FAQ</Link>
      </div>
    </main>
  );
}
