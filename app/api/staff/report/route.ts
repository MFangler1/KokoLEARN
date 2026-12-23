import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { staffReports } from "@/lib/db/schema";
import { sendEmail } from "@/lib/email/send";
import { getPortal } from "@/lib/portal/session";

const SEVERITIES = ["low", "normal", "high", "blocker"];

const text = (value: unknown, max: number) => (typeof value === "string" ? value.trim().slice(0, max) : "");
const escapeHtml = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export async function POST(req: Request) {
  const pass = await getPortal();
  if (!pass || (pass.r !== "staff" && pass.r !== "admin")) {
    return NextResponse.json({ error: "Not authorised." }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const title = text(body?.title, 160);
  const details = text(body?.details, 4000);
  const area = text(body?.area, 60) || "General";
  const severity = SEVERITIES.includes(body?.severity) ? body.severity : "normal";
  const pageUrl = text(body?.pageUrl, 400);
  if (!title || !details) {
    return NextResponse.json({ error: "A short title and the details are both needed." }, { status: 400 });
  }

  const db = await getDb();
  if (!db) return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  await db.insert(staffReports).values({
    id: crypto.randomUUID(),
    portalLabel: pass.l ?? "",
    area,
    severity,
    title,
    details,
    pageUrl: pageUrl || null,
    status: "open",
    createdAt: new Date(),
  });

  // The report is already saved, so a failed email must not fail the request.
  try {
    await sendEmail({
      to: "mark.fenty@gmail.com",
      subject: `[KokoLearn staff] ${severity.toUpperCase()}: ${title}`,
      html: `<h2>Staff issue report</h2>
<p><b>Title:</b> ${escapeHtml(title)}</p>
<p><b>Area:</b> ${escapeHtml(area)} &middot; <b>Severity:</b> ${escapeHtml(severity)}</p>
<p><b>From:</b> ${escapeHtml(pass.l ?? "staff")} (${pass.r})</p>
${pageUrl ? `<p><b>Page:</b> ${escapeHtml(pageUrl)}</p>` : ""}
<p><b>Details:</b></p><p>${escapeHtml(details).replace(/\n/g, "<br/>")}</p>`,
    });
  } catch (error) {
    console.error("Staff report email failed:", error);
  }
  return NextResponse.json({ ok: true });
}
