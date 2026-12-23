// ── Balloonable enquiry relay ──
// The enquiry form on balloonableevents.com posts here so the notification email
// can use this Worker's email binding. Removing this route breaks that form.

import { NextResponse } from "next/server";
import { sendEmail } from "@/lib/email/send";

const FIELDS: [string, string][] = [
  ["Name", "name"], ["Email", "email"], ["Phone", "phone"], ["Preferred contact", "contact"],
  ["Event date", "eventDate"], ["Event address", "eventAddress"], ["Services", "services"],
  ["Facebook", "facebook"], ["Notes", "notes"],
];

const escapeHtml = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export async function POST(req: Request) {
  const secret = process.env.ENQ_SECRET ?? "";
  if (!secret || req.headers.get("x-enq-secret") !== secret) {
    return NextResponse.json({ ok: false, error: "unauthorised" }, { status: 401 });
  }
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ ok: false, error: "bad json" }, { status: 400 });

  const value = (key: string) => String(body[key] ?? "").trim().slice(0, 2000);
  if (!value("email")) return NextResponse.json({ ok: false, error: "no email" }, { status: 400 });

  const cell = 'style="border:1px solid #e5e7eb"';
  const rows = FIELDS.map(
    ([label, key]) => `<tr><td ${cell}><b>${label}</b></td><td ${cell}>${escapeHtml(value(key)) || "-"}</td></tr>`
  ).join("");
  const ok = await sendEmail({
    to: "mark.fenty@gmail.com",
    subject: `Balloonable enquiry: ${value("name") || "Unknown"}`,
    html: `<div style="font-family:Helvetica,Arial,sans-serif;font-size:14px;color:#111">
<h2 style="color:#0f766e;margin:0 0 12px">New Balloonable enquiry</h2>
<table cellpadding="6" cellspacing="0" style="border-collapse:collapse">${rows}</table>
<p style="color:#555;margin-top:12px">Sent automatically from the enquiry form at balloonableevents.com.</p>
</div>`,
  });
  return NextResponse.json({ ok });
}
