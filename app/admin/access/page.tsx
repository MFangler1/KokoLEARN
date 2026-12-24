import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import AccessManager from "@/components/access-manager";
import { getAdminEmail } from "@/lib/auth/admin";
import { listAccessCodes } from "@/lib/portal/codes";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Access codes — KokoLearn.org", robots: { index: false, follow: false } };

export default async function AccessCodesPage() {
  if (!(await getAdminEmail(await headers()))) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-gray-50 px-4 text-center">
        <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-8 shadow-sm">
          <h1 className="text-2xl font-bold text-gray-900">Access restricted</h1>
          <p className="mt-2 text-sm text-gray-600">Sign in with an admin account first.</p>
          <Link href="/sign-in?redirect=/admin/access" className="mt-6 inline-block rounded-xl bg-primary-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-900">
            Sign in
          </Link>
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
          <div>
            <h1 className="text-lg font-bold text-gray-900">Access codes</h1>
            <p className="text-xs text-gray-600">Staff and demo portals for KokoLearn</p>
          </div>
          <Link href="/admin" className="text-sm font-semibold text-gray-600 hover:text-primary-800">Back to admin</Link>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8">
        <AccessManager initial={await listAccessCodes()} />
      </main>
    </div>
  );
}
