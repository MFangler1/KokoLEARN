import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import StaffReportForm from "@/components/staff-report-form";
import StaffSignOut from "@/components/staff-sign-out";
import { getPortal } from "@/lib/portal/session";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Staff area — KokoLearn.org", robots: { index: false, follow: false } };

export default async function StaffPage() {
  const pass = await getPortal();
  if (!pass || (pass.r !== "staff" && pass.r !== "admin")) redirect("/access?next=/staff");

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-4">
          <div>
            <h1 className="text-lg font-bold text-gray-900">KokoLearn staff area</h1>
            <p className="text-xs text-gray-600">
              {pass.r === "admin" ? "Admin access" : "Staff access"}
              {pass.l ? ` · ${pass.l}` : ""} · testing only
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/dashboard" className="text-xs font-semibold text-gray-600 hover:text-primary-800">Dashboard</Link>
            <StaffSignOut />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-4xl space-y-6 px-4 py-8">
        <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
          <h2 className="font-bold">Beta testing ground rules</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>Anything you change here is on the live product - keep tests to the test accounts.</li>
            <li>Report every technical, visual or flow problem below. Blank reports help nobody: say what you did and what happened.</li>
            <li>Do not share access codes outside the staff group.</li>
          </ul>
        </section>
        <StaffReportForm />
      </main>
    </div>
  );
}
