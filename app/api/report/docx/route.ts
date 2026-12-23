import { NextRequest, NextResponse } from "next/server";
import { initAuth } from "@/lib/auth/server";
import { canGenerateReport } from "@/lib/entitlements";
import { buildReport } from "@/lib/report/build-report";
import { buildInsights } from "@/lib/report/insights";
import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  Table,
  TableRow,
  TableCell,
  WidthType,
  AlignmentType,
  BorderStyle,
  ShadingType,
} from "docx";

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

    const today = new Date().toLocaleDateString("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });

    const primaryColor = "F97316";
    const secondaryColor = "EA580C";

    const doc = new Document({
      styles: {
        default: {
          document: {
            run: { font: "Arial", size: 22 },
          },
        },
      },
      sections: [
        {
          properties: {
            page: {
              margin: { top: 1134, right: 1134, bottom: 1134, left: 1134 },
            },
          },
          children: [
            // ── Header ──
            new Paragraph({
              text: "KokoLearn Progress Report",
              heading: HeadingLevel.HEADING_1,
              alignment: AlignmentType.CENTER,
              spacing: { after: 100 },
              run: { color: primaryColor, bold: true, size: 48 },
            }),
            new Paragraph({
              text: "AI-powered tutoring aligned to the UK National Curriculum",
              alignment: AlignmentType.CENTER,
              spacing: { after: 400 },
              run: { color: "888888", size: 20 },
            }),
            new Paragraph({
              text: `Generated: ${today}    |    Report for: ${child.name}, Age ${child.age}    |    Stage: ${child.age <= 7 ? "KS1" : "KS2"}`,
              alignment: AlignmentType.CENTER,
              spacing: { after: 400 },
              run: { color: "666666", size: 18 },
            }),

            // ── Horizontal Rule ──
            new Paragraph({
              border: {
                bottom: { color: primaryColor, space: 1, style: BorderStyle.SINGLE, size: 6 },
              },
              spacing: { after: 400 },
            }),

            // ── Overview ──
            new Paragraph({
              text: "Overview",
              heading: HeadingLevel.HEADING_2,
              spacing: { after: 200 },
              run: { color: primaryColor, bold: true, size: 28 },
            }),

            new Table({
              width: { size: 100, type: WidthType.PERCENTAGE },
              rows: [
                new TableRow({
                  children: [
                    createStatCell("Lessons Completed", String(child.stats.lessonsCompleted), primaryColor),
                    createStatCell("Learning Hours", String(child.stats.learningHours), "D97706"),
                    createStatCell("Average Score", `${child.stats.avgProgress}%`, "059669"),
                    createStatCell("Current Streak", `${child.stats.currentStreak} days`, "DC2626"),
                  ],
                }),
              ],
            }),

            new Paragraph({ spacing: { after: 300 }, children: [] }),

            // ── Subject Breakdown ──
            new Paragraph({
              text: "Subject breakdown",
              heading: HeadingLevel.HEADING_2,
              spacing: { after: 200 },
              run: { color: secondaryColor, bold: true, size: 28 },
            }),

            ...child.subjectProgress.map(
              (s: { subject: string; progress: number; color: string }) =>
                new Paragraph({
                  spacing: { after: 100 },
                  children: [
                    new TextRun({ text: s.subject.padEnd(18, " "), bold: true, size: 20, font: "Arial" }),
                    new TextRun({
                      text: `${"█".repeat(Math.round(s.progress / 5))}${"░".repeat(20 - Math.round(s.progress / 5))}`,
                      color: (s.color || "#F97316").replace("#", ""),
                      size: 16,
                    }),
                    new TextRun({ text: `  ${s.progress}%`, bold: true, size: 20, color: s.color.replace("#", "") }),
                  ],
                })
            ),

            new Paragraph({ spacing: { after: 300 }, children: [] }),

            // ── What the lessons show ──
            ...bulletSection("Strengths", insights.strengths, "059669"),
            ...bulletSection("Areas to focus", insights.focus, "D97706"),

            // ── Curriculum objectives ──
            ...(child.curriculumObjectives.length ? [new Paragraph({
              text: `National Curriculum objectives - ${child.age <= 7 ? "KS1" : "KS2"}`,
              heading: HeadingLevel.HEADING_2,
              spacing: { after: 200 },
              run: { color: primaryColor, bold: true, size: 28 },
            })] : []),

            ...child.curriculumObjectives.map(
              (obj: { stage: string; subject: string; total: number; completed: number }) => {
                const pct = Math.round((obj.completed / obj.total) * 100);
                return new Paragraph({
                  spacing: { after: 80 },
                  children: [
                    new TextRun({ text: `${obj.stage} ${obj.subject}  `, bold: true, size: 20 }),
                    new TextRun({ text: `${obj.completed} met of ${obj.total} tried  `, size: 20, color: "666666" }),
                    new TextRun({
                      text: `${"█".repeat(Math.round(pct / 5))}${"░".repeat(20 - Math.round(pct / 5))}`,
                      color: primaryColor,
                      size: 16,
                    }),
                    new TextRun({ text: `  ${pct}%`, bold: true, size: 20, color: primaryColor }),
                  ],
                });
              }
            ),

            new Paragraph({ spacing: { after: 300 }, children: [] }),

            // ── Recent Activity ──
            new Paragraph({
              text: "Recent Lesson Activity",
              heading: HeadingLevel.HEADING_2,
              spacing: { after: 200 },
              run: { color: secondaryColor, bold: true, size: 28 },
            }),

            ...child.recentLessons.map(
              (l: { emoji: string; topic: string; subject: string; timeAgo: string; score: number }) =>
                new Paragraph({
                  spacing: { after: 80 },
                  children: [
                    new TextRun({ text: `${l.emoji}  ${l.topic}  `, size: 20 }),
                    new TextRun({ text: `${l.subject} · ${l.timeAgo}  `, size: 18, color: "888888" }),
                    new TextRun({
                      text: `${l.score}%`,
                      bold: true,
                      size: 20,
                      color: l.score >= 80 ? "059669" : l.score >= 60 ? "D97706" : "DC2626",
                    }),
                  ],
                })
            ),

            new Paragraph({ spacing: { after: 300 }, children: [] }),

            ...bulletSection("Suggested next steps", insights.nextSteps, primaryColor),

            // ── Footer ──
            new Paragraph({
              border: {
                top: { color: primaryColor, space: 1, style: BorderStyle.SINGLE, size: 6 },
              },
              spacing: { before: 400, after: 100 },
            }),
            new Paragraph({
              text: "Generated by KokoLearn.org - AI-powered tutoring aligned to the UK National Curriculum",
              alignment: AlignmentType.CENTER,
              run: { size: 16, color: "999999" },
            }),
            new Paragraph({
              text: "A brand of AiConsultancy.org.uk · https://kokolearn.org",
              alignment: AlignmentType.CENTER,
              run: { size: 16, color: "999999" },
            }),
          ],
        },
      ],
    });

    const buffer = await Packer.toBuffer(doc);
    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Disposition": `attachment; filename="${safeName}.docx"`,
      },
    });
  } catch (error) {
    console.error("DOCX generation failed:", error);
    return NextResponse.json({ error: "Failed to generate DOCX" }, { status: 500 });
  }
}

// Helper: a heading and bullet points, or nothing when there is nothing to say
function bulletSection(title: string, items: string[], color: string): Paragraph[] {
  if (!items.length) return [];
  return [
    new Paragraph({
      heading: HeadingLevel.HEADING_2,
      spacing: { before: 200, after: 120 },
      children: [new TextRun({ text: title, color, bold: true, size: 28 })],
    }),
    ...items.map((text) => new Paragraph({ text, bullet: { level: 0 }, spacing: { after: 80 } })),
  ];
}

// Helper: create a styled stat table cell
function createStatCell(label: string, value: string, color: string) {
  return new TableCell({
    width: { size: 25, type: WidthType.PERCENTAGE },
    shading: { type: ShadingType.SOLID, color: "FFFFFF", fill: "FFF7ED" },
    margins: { top: 100, bottom: 100, left: 80, right: 80 },
    children: [
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 50 },
        children: [new TextRun({ text: label, size: 16, color: "888888" })],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [new TextRun({ text: value, size: 28, bold: true, color: color })],
      }),
    ],
  });
}
