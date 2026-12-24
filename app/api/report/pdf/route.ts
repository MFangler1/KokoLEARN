// ── Professional child report (PDF) ──
// A4 portrait, clean professional layout: Arial-class typography, teal headings,
// no emoji, no em dashes. Mirrors the .docx export payload so both can be
// generated from the same data.

import { NextRequest, NextResponse } from "next/server";
import { initAuth } from "@/lib/auth/server";
import { canGenerateReport } from "@/lib/entitlements";
import { buildReport } from "@/lib/report/build-report";
import { buildInsights } from "@/lib/report/insights";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

const TEAL = rgb(0, 0.502, 0.502);
const INK = rgb(0.13, 0.15, 0.18);
const MUTED = rgb(0.45, 0.47, 0.5);
const LINE = rgb(0.85, 0.87, 0.89);

const PAGE_W = 595.28; // A4 portrait
const PAGE_H = 841.89;
const MARGIN = 56.7; // ~20mm
const CONTENT_W = PAGE_W - MARGIN * 2;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const childName = typeof body?.childName === "string" ? body.childName : undefined;

    // ── Entitlement check ──
    const auth = await initAuth();
    const session = await auth.api.getSession({ headers: new Headers(request.headers) });
    if (!session?.user) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }
    // Built here from saved lessons, never from what the browser sends.
    const { report } = await buildReport(session.user.id, childName);
    if (!report) {
      return NextResponse.json({ error: "No child profile found for this account yet." }, { status: 404 });
    }
    const insights = buildInsights(report);
    const child = { ...report.child, ...report };
    const safeName = (typeof body?.filename === "string" && body.filename ? body.filename : `${report.child.name}-progress-report`)
      .replace(/[^a-zA-Z0-9-_]/g, "-");
    const entitlement = await canGenerateReport(
      session.user.id,
      session.user.email,
      report.child.id
    );
    if (!entitlement.allowed) {
      return NextResponse.json(
        {
          error: "Professional report is not active for this child. Add it for £3/month to download.",
          code: "report_addon_required",
        },
        { status: 403 }
      );
    }

    const pdf = await PDFDocument.create();
    const regular = await pdf.embedFont(StandardFonts.Helvetica);
    const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
    const italic = await pdf.embedFont(StandardFonts.HelveticaOblique);

    let page = pdf.addPage([PAGE_W, PAGE_H]);
    let y = PAGE_H - MARGIN;

    const wrap = (text: string, font: typeof regular, size: number, maxWidth: number) => {
      const words = text.split(/\s+/);
      const lines: string[] = [];
      let current = "";
      for (const w of words) {
        const candidate = current ? `${current} ${w}` : w;
        if (font.widthOfTextAtSize(candidate, size) > maxWidth && current) {
          lines.push(current);
          current = w;
        } else {
          current = candidate;
        }
      }
      if (current) lines.push(current);
      return lines;
    };

    // The built-in PDF fonts only cover Western European characters.
    const printable = (text: string) =>
      text.replace(/[^\u0020-\u007e\u00a0-\u00ff\u2013\u2014\u2018\u2019\u201c\u201d]/g, "").replace(/\s+/g, " ").trim();

    /** Starts a new page when the next block won't fit on this one. */
    const ensureSpace = (needed: number) => {
      if (y - needed < MARGIN) {
        page = pdf.addPage([PAGE_W, PAGE_H]);
        y = PAGE_H - MARGIN;
      }
    };

    const heading = (text: string) => {
      ensureSpace(50);
      page.drawText(text, { x: MARGIN, y, size: 14, font: bold, color: TEAL });
      y -= 20;
    };

    const bullets = (title: string, items: string[]) => {
      if (!items.length) return;
      heading(title);
      for (const item of items) {
        wrap(printable(item), regular, 10.5, CONTENT_W - 18).forEach((line, i) => {
          ensureSpace(16);
          if (i === 0) page.drawText("-", { x: MARGIN + 4, y, size: 10.5, font: regular, color: INK });
          page.drawText(line, { x: MARGIN + 14, y, size: 10.5, font: regular, color: INK });
          y -= 15;
        });
        y -= 3;
      }
      y -= 8;
    };

    // ── Cover header with logo ──
    try {
      const base = process.env.NEXT_PUBLIC_SITE_URL || "https://kokolearn.org";
      let logoRes: Response | null = null;
      try {
        const { getCloudflareContext } = await import("@opennextjs/cloudflare");
        const { env } = await getCloudflareContext({ async: true });
        const assets = (env as unknown as { ASSETS?: { fetch: (u: URL | string) => Promise<Response> } }).ASSETS;
        if (assets) {
          logoRes = await assets.fetch(new URL("/images/kokolearn-logo-report.png", base));
        }
      } catch {
        logoRes = null;
      }
      if (!logoRes || !logoRes.ok) {
        logoRes = await fetch(`${base}/images/kokolearn-logo-report.png`);
      }
      if (logoRes.ok) {
        const logoBytes = await logoRes.arrayBuffer();
        const logo = await pdf.embedPng(logoBytes);
        const logoW = 170;
        const logoH = (logo.height / logo.width) * logoW;
        page.drawImage(logo, { x: MARGIN, y: y - logoH, width: logoW, height: logoH });
        y -= logoH + 18;
      }
    } catch {
      // Logo is optional; continue without it.
    }

    // ── Title ──
    page.drawText("KokoLearn Progress Report", {
      x: MARGIN,
      y: y - 26,
      size: 22,
      font: bold,
      color: TEAL,
    });
    y -= 46;

    page.drawText("Personalised learning aligned to the UK National Curriculum", {
      x: MARGIN,
      y,
      size: 10.5,
      font: regular,
      color: MUTED,
    });
    y -= 18;

    const today = new Date().toLocaleDateString("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
    const stage = child.age <= 7 ? "KS1" : "KS2";
    page.drawText(
      `Report for: ${printable(child.name)}, age ${child.age}   |   Stage: ${stage}   |   Generated: ${today}`,
      { x: MARGIN, y, size: 10, font: regular, color: INK }
    );
    y -= 16;

    page.drawLine({
      start: { x: MARGIN, y },
      end: { x: PAGE_W - MARGIN, y },
      thickness: 1.4,
      color: TEAL,
    });
    y -= 26;

    // ── Overview ──
    page.drawText("Overview", { x: MARGIN, y, size: 14, font: bold, color: TEAL });
    y -= 20;

    const stats = [
      ["Lessons completed", String(child.stats.lessonsCompleted)],
      ["Learning time", String(child.stats.learningHours)],
      ["Average score", `${child.stats.avgProgress}%`],
      ["Current streak", `${child.stats.currentStreak} days`],
    ];
    const colW = CONTENT_W / 4;
    stats.forEach(([label, value], i) => {
      const x = MARGIN + colW * i;
      page.drawRectangle({
        x,
        y: y - 42,
        width: colW - 10,
        height: 42,
        borderColor: LINE,
        borderWidth: 1,
        color: rgb(0.98, 0.99, 0.99),
      });
      page.drawText(value, { x: x + 8, y: y - 20, size: 13, font: bold, color: INK });
      page.drawText(label, { x: x + 8, y: y - 34, size: 8.5, font: regular, color: MUTED });
    });
    y -= 62;

    // ── Subject breakdown ──
    page.drawText("Subject breakdown", { x: MARGIN, y, size: 14, font: bold, color: TEAL });
    y -= 20;

    const barW = CONTENT_W - 170;
    child.subjectProgress.forEach((s) => {
      ensureSpace(24);
      page.drawText(printable(s.subject), { x: MARGIN, y, size: 10.5, font: bold, color: INK });
      const trackX = MARGIN + 130;
      page.drawRectangle({ x: trackX, y: y - 1, width: barW, height: 9, color: rgb(0.93, 0.94, 0.95) });
      const filled = Math.max(0, Math.min(100, s.progress));
      page.drawRectangle({
        x: trackX,
        y: y - 1,
        width: (barW * filled) / 100,
        height: 9,
        color: TEAL,
      });
      page.drawText(`${s.progress}%`, {
        x: trackX + barW + 8,
        y,
        size: 10,
        font: bold,
        color: INK,
      });
      y -= 22;
    });
    y -= 8;

    // ── What the lessons show ──
    bullets("Strengths", insights.strengths);
    bullets("Areas to focus", insights.focus);
    bullets(
      "National Curriculum objectives",
      child.curriculumObjectives.map((o) => `${o.stage} ${o.subject}: ${o.completed} met of ${o.total} tried`)
    );
    bullets(
      "Recent lessons",
      child.recentLessons.map((l) => `${l.topic}: ${[l.subject, l.timeAgo, `${l.score}%`].filter(Boolean).join(", ")}`)
    );
    bullets("Suggested next steps", insights.nextSteps);

    // ── Footer on every page ──
    const pages = pdf.getPages();
    pages.forEach((p, i) => {
      p.drawLine({
        start: { x: MARGIN, y: MARGIN - 14 },
        end: { x: PAGE_W - MARGIN, y: MARGIN - 14 },
        thickness: 0.7,
        color: LINE,
      });
      p.drawText("KokoLearn.org - personalised learning for UK children", {
        x: MARGIN,
        y: MARGIN - 26,
        size: 8.5,
        font: italic,
        color: MUTED,
      });
      p.drawText(`Page ${i + 1} of ${pages.length}`, {
        x: PAGE_W - MARGIN - 60,
        y: MARGIN - 26,
        size: 8.5,
        font: regular,
        color: MUTED,
      });
    });

    const bytes = await pdf.save();

    return new NextResponse(Buffer.from(bytes), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${safeName}.pdf"`,
      },
    });
  } catch (err) {
    console.error("PDF report generation failed:", err);
    return NextResponse.json({ error: "Failed to generate PDF report" }, { status: 500 });
  }
}
