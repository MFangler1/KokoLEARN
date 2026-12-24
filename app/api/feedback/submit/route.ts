// ── Trial feedback form ──
// Saves the answers in D1 and thanks the parent by email. Because it sends mail
// to an address someone types in, it has the same abuse checks as the enquiry form.

import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { feedbackResponses } from "@/lib/db/schema";
import { sendEmail } from "@/lib/email/send";
import { feedbackThankYouEmail } from "@/lib/email/templates";
import { rateLimit } from "@/lib/security/rate-limit";
import { verifyTurnstile } from "@/lib/security/turnstile";

const clean = (value: unknown, max = 2000) => (typeof value === "string" ? value.trim().slice(0, max) : "");

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ ok: false, error: "Could not read your answers." }, { status: 400 });

  const email = clean(body.email, 200).toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return NextResponse.json({ ok: false, error: "Please add an email address so we can reply." }, { status: 400 });
  }

  const ip = req.headers.get("cf-connecting-ip") ?? req.headers.get("x-forwarded-for") ?? "";
  const limit = await rateLimit("feedback", ip || "unknown", 5, 3600);
  if (!limit.ok) {
    return NextResponse.json(
      { ok: false, error: "We've already had a few replies from this connection. Please email support@kokolearn.org instead." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } }
    );
  }
  const captcha = await verifyTurnstile(req.headers.get("x-captcha-response") ?? "", ip);
  if (!captcha.ok) {
    return NextResponse.json({ ok: false, error: "Please complete the quick verification and try again." }, { status: 400 });
  }

  try {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    await db.insert(feedbackResponses).values({
      id: crypto.randomUUID(),
      email,
      siteEasy: clean(body.siteEasy, 60),
      lessonEasy: clean(body.lessonEasy, 60),
      technical: clean(body.technical, 80),
      device: clean(body.device, 40),
      childLesson: clean(body.childLesson, 60),
      childOpinion: clean(body.childOpinion, 60),
      recommend: clean(body.recommend, 40),
      workedWell: clean(body.workedWell),
      fixFirst: clean(body.fixFirst),
      createdAt: Date.now(),
      source: "kokolearn.org/feedback",
    });
  } catch (error) {
    console.error("[FEEDBACK] could not save:", error);
    return NextResponse.json({ ok: false, error: "Could not send that just now. Please try again." }, { status: 503 });
  }

  await sendEmail({ to: email, ...feedbackThankYouEmail() });
  return NextResponse.json({ ok: true });
}
