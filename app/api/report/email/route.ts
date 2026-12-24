// Emails a child's progress report to the signed-in parent's own address.

import { NextResponse } from "next/server";
import { initAuth } from "@/lib/auth/server";
import { sendEmail } from "@/lib/email/send";
import { canGenerateReport } from "@/lib/entitlements";
import { buildReport } from "@/lib/report/build-report";

const TEAL = "#008080";
const escapeHtml = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const row = (label: string, value: string) =>
  `<tr><td style="padding:6px 0;color:#6b7280;font-size:14px;">${escapeHtml(label)}</td><td style="padding:6px 0;color:#111827;font-size:14px;font-weight:600;text-align:right;">${escapeHtml(value)}</td></tr>`;
const table = (rows: string) =>
  `<table style="width:100%;border-collapse:collapse;border-top:1px solid #e5e7eb;margin-bottom:20px;">${rows}</table>`;
const heading = (text: string) => `<h2 style="color:${TEAL};font-size:16px;margin:0 0 8px;">${text}</h2>`;

export async function POST(req: Request) {
  try {
    const auth = await initAuth();
    const session = await auth.api.getSession({ headers: req.headers });
    if (!session?.user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const childName = typeof body?.childName === "string" ? body.childName : undefined;
    const { report } = await buildReport(session.user.id, childName);
    if (!report) {
      return NextResponse.json({ error: "No child profile found for this account yet." }, { status: 404 });
    }
    const access = await canGenerateReport(session.user.id, session.user.email, report.child.id);
    if (!access.allowed) {
      return NextResponse.json(
        { error: "The professional report is not active for this child. Add it for £3 a month to email it.", code: "report_addon_required" },
        { status: 402 }
      );
    }

    const { child, stats, subjectProgress, recentLessons } = report;
    const html = `<div style="font-family:Arial,Helvetica,sans-serif;max-width:600px;margin:0 auto;padding:24px;color:#111827;">
<h1 style="color:${TEAL};font-size:22px;margin:0 0 4px;">KokoLearn Progress Report</h1>
<p style="color:#6b7280;font-size:14px;margin:0 0 20px;">${escapeHtml(child.name)}${child.age ? `, age ${child.age}` : ""}</p>
${table(
  row("Lessons completed", String(stats.lessonsCompleted)) +
    row("Learning time", stats.learningHours) +
    row("Average score", `${stats.avgProgress}%`) +
    row("Current streak", `${stats.currentStreak} days`)
)}
${heading("Progress by subject")}
${table(subjectProgress.map((s) => row(s.subject, `${s.progress}%`)).join("") || row("No lessons yet", "0%"))}
${heading("Recent lessons")}
${table(recentLessons.map((l) => row(`${l.emoji} ${l.topic}`, `${l.subject} ${l.score}%`)).join("") || row("No completed lessons yet", ""))}
<p style="font-size:14px;margin:0 0 8px;"><a href="https://kokolearn.org/dashboard/reports" style="color:${TEAL};">Open the full report</a></p>
<p style="color:#6b7280;font-size:12px;margin:16px 0 0;">KokoLearn · kokolearn.org</p></div>`;

    const sent = await sendEmail({ to: session.user.email, subject: `KokoLearn progress report for ${child.name}`, html });
    return sent
      ? NextResponse.json({ ok: true, sentTo: session.user.email, child: child.name })
      : NextResponse.json({ error: "The report email could not be sent. Please try again." }, { status: 502 });
  } catch (error) {
    console.error("Report email error:", error);
    return NextResponse.json({ error: "Failed to email the report" }, { status: 500 });
  }
}
