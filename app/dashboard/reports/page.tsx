"use client";

import { useCallback, useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useSession } from "@/lib/auth/client";
import type { ReportChild, ReportData } from "@/lib/report/build-report";
import type { ReportInsights } from "@/lib/report/insights";
import Image from "next/image";
import {
  ArrowLeft,
  Download,
  FileText,
  Mail,
  Printer,
  Check,
  Loader2,
  Users,
  Clock,
  TrendingUp,
  Target,
  Calendar,
  ChevronDown,
  SendHorizonal,
  Save,
  FileDown,
} from "lucide-react";

// ── Types ──
type Child = ReportChild & Omit<ReportData, "child"> & { insights: ReportInsights };

// Shown until the child's saved progress has loaded, and when there is none.
const EMPTY_CHILD: Child = {
  id: "", name: "your child", age: 0, avatar: "🐣",
  stats: { lessonsCompleted: 0, learningHours: "0h 0m", avgProgress: 0, currentStreak: 0 },
  subjectProgress: [], weeklyProgress: [], monthlyProgress: [], curriculumObjectives: [], recentLessons: [],
  daysSinceLastLesson: null,
  insights: { strengths: [], focus: [], nextSteps: [] },
};

const reportFilename = (name: string) => `KokoLearn-Report-${name}-${new Date().toISOString().split("T")[0]}`;

type ExportFormat = "pdf" | "docx" | "email" | null;

function InsightCard({ title, items, className }: { title: string; items: string[]; className: string }) {
  return (
    <div className={`rounded-xl border p-5 ${className}`}>
      <h4 className="mb-3 text-sm font-bold text-gray-900">{title}</h4>
      <ul className="list-disc space-y-1.5 pl-4 text-sm text-gray-700">
        {items.map((item) => <li key={item}>{item}</li>)}
      </ul>
    </div>
  );
}

export default function ReportPage() {
  const { data: session } = useSession();
  const [child, setChild] = useState<Child>(EMPTY_CHILD);
  const [childList, setChildList] = useState<ReportChild[]>([]);
  const [loadState, setLoadState] = useState<"loading" | "ready" | "empty" | "error">("loading");
  const [exportFormat, setExportFormat] = useState<ExportFormat>(null);
  const [customFilename, setCustomFilename] = useState(reportFilename(EMPTY_CHILD.name));
  const [isGenerating, setIsGenerating] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [showSuccess, setShowSuccess] = useState(false);
  // Professional Report add-on (£3/month per child)
  const [needsAddon, setNeedsAddon] = useState(false);
  const [buyingReport, setBuyingReport] = useState(false);
  const [reportActivated, setReportActivated] = useState(false);

  // Confirmation when Stripe sends us back after a successful add-on purchase.
  useEffect(() => {
    if (typeof window !== "undefined" && window.location.search.includes("report=active")) {
      setReportActivated(true);
    }
  }, []);
  const reportRef = useRef<HTMLDivElement>(null);

  // ── Load the child's saved progress ──
  const loadReport = useCallback(async (childName?: string) => {
    try {
      const res = await fetch("/api/report/data", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(childName ? { childName } : {}),
      });
      if (!res.ok) throw new Error("Report unavailable");
      const data = await res.json();
      setChildList(data.children ?? []);
      if (!data.report) {
        setLoadState(data.storage === "ok" ? "empty" : "error");
        return;
      }
      const { child: summary, ...progress } = data.report;
      setChild({ ...summary, ...progress, insights: data.insights });
      setCustomFilename(reportFilename(summary.name));
      setLoadState(progress.stats.lessonsCompleted > 0 ? "ready" : "empty");
    } catch {
      setLoadState("error");
    }
  }, []);

  const userId = session?.user?.id;
  useEffect(() => {
    if (userId) loadReport();
  }, [userId, loadReport]);

  // ── PDF Export (browser print → Save as PDF) ──
  // ── PDF Export (professional generated PDF) ──
  const handlePdfExport = async () => {
    setIsGenerating(true);
    setExportFormat("pdf");
    try {
      const res = await fetch("/api/report/pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ childName: child.name, filename: customFilename }),
      });
      if (res.status === 403) {
        setNeedsAddon(true);
        return;
      }
      if (!res.ok) throw new Error("Generation failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${customFilename}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 4000);
    } catch (err) {
      alert("PDF generation failed. Please try the Word version instead.");
    } finally {
      setIsGenerating(false);
      setExportFormat(null);
    }
  };

  // ── DOCX Export ──
  const handleDocxExport = async () => {
    setIsGenerating(true);
    setExportFormat("docx");
    try {
      const res = await fetch("/api/report/docx", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ childName: child.name, filename: customFilename }),
      });
      if (res.status === 403) {
        setNeedsAddon(true);
        return;
      }
      if (!res.ok) throw new Error("Generation failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${customFilename}.docx`;
      a.click();
      URL.revokeObjectURL(url);
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 4000);
    } catch (err) {
      alert("DOCX generation failed. Please try PDF instead.");
    } finally {
      setIsGenerating(false);
      setExportFormat(null);
    }
  };

  // ── Buy the Professional Report add-on (£3/month, per child) ──
  const handleBuyReport = async () => {
    setBuyingReport(true);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ addon: "professional_report", childId: child.id }),
      });
      const data = await res.json();
      if (data?.url) {
        window.location.href = data.url;
        return;
      }
      alert(data?.error || "Could not start checkout. Please try again.");
    } catch {
      alert("Could not start checkout. Please try again.");
    } finally {
      setBuyingReport(false);
    }
  };

  // ── Email Export ──
  const handleEmailExport = async () => {
    setIsGenerating(true);
    setExportFormat("email");
    try {
      const res = await fetch("/api/report/email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ childName: child.name }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 402) {
        setNeedsAddon(true);
        return;
      }
      if (!res.ok) {
        alert(data?.error || "The report email could not be sent. Please try again.");
        return;
      }
      setSentTo(data.sentTo);
      setShowSuccess(true);
      setTimeout(() => {
        setShowSuccess(false);
        setSentTo(null);
      }, 4000);
    } catch {
      alert("The report email could not be sent. Please check your connection and try again.");
    } finally {
      setIsGenerating(false);
      setExportFormat(null);
    }
  };

  const today = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

  return (
    <div className="min-h-screen bg-gray-50">
      {/* ── Header ── */}
      <header className="sticky top-0 z-40 border-b border-gray-100 bg-white/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <Link href="/dashboard" className="flex items-center gap-1.5 text-sm font-medium text-gray-500 hover:text-primary transition-colors">
              <ArrowLeft className="h-4 w-4" />
              Back to Dashboard
            </Link>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-primary to-secondary text-sm font-bold text-white">
              MF
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {/* ── Export Controls ── */}
        <div className="mb-8 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm print:hidden">
          <h1 className="text-xl font-bold text-gray-900 mb-1">Generate Report</h1>
          <p className="text-sm text-gray-500 mb-6">Select a format below to export {child.name}&apos;s progress report.</p>

          {loadState === "empty" && (
            <p className="mb-6 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
              No completed lessons are on this account yet. This report is built from your real saved progress and fills in as lessons are finished.
            </p>
          )}
          {loadState === "error" && (
            <p role="alert" className="mb-6 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
              We couldn&apos;t load your saved progress. Please refresh the page to try again.
            </p>
          )}

          {/* Child selector */}
          <div className="mb-6 flex flex-wrap items-center gap-2">
            {childList.map((c) => (
              <button
                key={c.id}
                onClick={() => loadReport(c.name)}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-all ${
                  child.id === c.id
                    ? "bg-gradient-to-r from-primary to-secondary text-white shadow-lg shadow-primary/20"
                    : "bg-white border border-gray-200 text-gray-600 hover:border-primary/30"
                }`}
              >
                <span className="text-lg">{c.avatar}</span>
                {c.name}, age {c.age}
              </button>
            ))}
          </div>

          {/* Filename */}
          <div className="mb-6">
            <label className="block text-sm font-semibold text-gray-700 mb-1.5 flex items-center gap-1.5">
              <FileText className="h-4 w-4 text-gray-400" />
              Filename
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={customFilename}
                onChange={(e) => setCustomFilename(e.target.value)}
                className="flex-1 rounded-xl border border-gray-200 px-4 py-2.5 text-sm text-gray-900 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
              />
              <span className="text-sm text-gray-400 font-medium">.pdf / .docx</span>
            </div>
          </div>

          {/* Professional Report add-on (£3/month per child) */}
          {reportActivated && (
            <div className="mb-6 rounded-2xl border-2 border-green-200 bg-green-50/60 p-4 text-sm text-green-800">
              Professional Report is now active for {child.name}. You can download the PDF and Word versions below.
            </div>
          )}
          <div
            className={`mb-6 rounded-2xl border-2 p-6 ${
              needsAddon ? "border-primary bg-primary-50/60" : "border-gray-200 bg-white"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary-50">
                  <FileText className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <p className="font-bold text-gray-900">Professional Report — £3/month</p>
                  <p className="text-sm text-gray-500">
                    {needsAddon
                      ? `Add the Professional Report for ${child.name} to download the full PDF and Word versions.`
                      : `Unlock downloadable PDF and Word reports for ${child.name}. Cancel any time.`}
                  </p>
                </div>
              </div>
              <button
                onClick={handleBuyReport}
                disabled={buyingReport}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-primary to-secondary px-6 py-3 text-sm font-semibold text-white shadow-lg hover:shadow-xl transition-all disabled:opacity-50"
              >
                {buyingReport ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Download className="h-4 w-4" />
                )}
                Add for {child.name} — £3/month
              </button>
            </div>
          </div>

          {/* Export buttons — 3-column grid */}
          <div className="grid gap-4 sm:grid-cols-3">
            {/* PDF */}
            <button
              onClick={handlePdfExport}
              disabled={isGenerating}
              className="group flex flex-col items-center gap-3 rounded-2xl border-2 border-gray-200 bg-white p-6 hover:border-red-300 hover:bg-red-50/30 transition-all disabled:opacity-50"
            >
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 group-hover:bg-red-100 transition-colors">
                {isGenerating && exportFormat === "pdf" ? (
                  <Loader2 className="h-7 w-7 text-red-500 animate-spin" />
                ) : (
                  <FileText className="h-7 w-7 text-red-500" />
                )}
              </div>
              <div className="text-center">
                <p className="font-bold text-gray-900">Download .pdf</p>
                <p className="text-xs text-gray-500 mt-0.5">Professional PDF report</p>
              </div>
            </button>

            {/* DOCX */}
            <button
              onClick={handleDocxExport}
              disabled={isGenerating}
              className="group flex flex-col items-center gap-3 rounded-2xl border-2 border-gray-200 bg-white p-6 hover:border-blue-300 hover:bg-blue-50/30 transition-all disabled:opacity-50"
            >
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 group-hover:bg-blue-100 transition-colors">
                {isGenerating && exportFormat === "docx" ? (
                  <Loader2 className="h-7 w-7 text-blue-500 animate-spin" />
                ) : (
                  <FileDown className="h-7 w-7 text-blue-500" />
                )}
              </div>
              <div className="text-center">
                <p className="font-bold text-gray-900">Download .docx</p>
                <p className="text-xs text-gray-500 mt-0.5">Editable Word document</p>
              </div>
            </button>

            {/* Email */}
            <div className="rounded-2xl border-2 border-gray-200 bg-white p-6 flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-green-50">
                  <Mail className="h-7 w-7 text-green-500" />
                </div>
                <div>
                  <p className="font-bold text-gray-900">Email Report</p>
                  <p className="text-xs text-gray-500">Send directly to inbox</p>
                </div>
              </div>

              <p className="text-xs text-gray-600">
                We&apos;ll send it to {session?.user?.email ?? "the email address on your account"}.
              </p>
              <button
                onClick={handleEmailExport}
                disabled={isGenerating}
                className="mt-auto inline-flex items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-primary to-secondary px-3 py-2 text-sm font-semibold text-white hover:shadow-lg transition-all disabled:opacity-50"
              >
                {isGenerating && exportFormat === "email" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <SendHorizonal className="h-4 w-4" />
                )}
                Send to me
              </button>
            </div>
          </div>

          {/* Success toast */}
          {showSuccess && (
            <div className="mt-4 flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm font-medium text-emerald-700 animate-fade-in">
              <Check className="h-4 w-4" />
              {sentTo ? `Report emailed to ${sentTo}!` : "Report downloaded successfully!"}
            </div>
          )}
        </div>

        {/* ── Report Preview ── */}
        <div ref={reportRef} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden report-preview">
          {/* Print header (visible only when printing) */}
          <div className="hidden print:block p-8 border-b-4 border-primary">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold text-gray-900">KokoLearn Progress Report</h1>
                <p className="text-gray-500 mt-1">AI-powered tutoring aligned to the UK National Curriculum</p>
              </div>
              <div className="text-right text-sm text-gray-500">
                <p>Generated: {today}</p>
                <p>Report for: {child.name}, Age {child.age}</p>
              </div>
            </div>
          </div>

          {/* Screen header */}
          <div className="print:hidden p-6 sm:p-8 border-b border-gray-100 bg-gradient-to-r from-primary-50 to-white">
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-primary mb-1">Progress Report</p>
                <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                  {child.avatar} {child.name}&apos;s Learning Journey
                </h2>
                <p className="text-sm text-gray-500 mt-0.5">Generated {today} · Age {child.age} · {child.age <= 7 ? "KS1" : "KS2"}</p>
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-400">
                <Calendar className="h-4 w-4" />
                {today}
              </div>
            </div>
          </div>

          <div className="p-6 sm:p-8 space-y-8">
            {/* ── Stats Overview ── */}
            <section>
              <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-primary" />
                Overview
              </h3>
              <div className="grid gap-4 xs:grid-cols-2 lg:grid-cols-4">
                {[
                  { label: "Lessons Completed", value: child.stats.lessonsCompleted, bg: "bg-primary-50", color: "text-primary" },
                  { label: "Learning Hours", value: child.stats.learningHours, bg: "bg-amber-50", color: "text-amber-600" },
                  { label: "Average Score", value: `${child.stats.avgProgress}%`, bg: "bg-emerald-50", color: "text-emerald-600" },
                  { label: "Current Streak", value: `${child.stats.currentStreak} days 🔥`, bg: "bg-red-50", color: "text-red-500" },
                ].map((s) => (
                  <div key={s.label} className={`rounded-xl ${s.bg} p-4`}>
                    <p className="text-xs font-medium text-gray-500">{s.label}</p>
                    <p className={`text-2xl font-bold ${s.color} mt-1`}>{s.value}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* ── Subject Breakdown ── */}
            <section>
              <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                <Target className="h-5 w-5 text-secondary" />
                Subject Breakdown
              </h3>
              <div className="space-y-3">
                {child.subjectProgress.map((s) => (
                  <div key={s.subject} className="flex items-center gap-4">
                    <span className="w-24 text-sm font-medium text-gray-700">{s.subject}</span>
                    <div className="flex-1 h-3 rounded-full bg-gray-100 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-700"
                        style={{ width: `${s.progress}%`, background: s.color }}
                      />
                    </div>
                    <span className="w-10 text-right text-sm font-bold" style={{ color: s.color }}>{s.progress}%</span>
                  </div>
                ))}
              </div>
            </section>

            {/* ── Strengths & areas to focus ── */}
            {(child.insights.strengths.length > 0 || child.insights.focus.length > 0) && (
              <section>
                <h3 className="text-lg font-bold text-gray-900 mb-4">What the lessons show</h3>
                <div className="grid gap-4 sm:grid-cols-2">
                  {child.insights.strengths.length > 0 && (
                    <InsightCard title="✅ Strengths" items={child.insights.strengths} className="border-emerald-200 bg-emerald-50/50" />
                  )}
                  {child.insights.focus.length > 0 && (
                    <InsightCard title="🎯 Areas to focus" items={child.insights.focus} className="border-amber-200 bg-amber-50/50" />
                  )}
                </div>
              </section>
            )}

            {/* ── Curriculum Objectives ── */}
            {child.curriculumObjectives.length > 0 && <section>
              <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                <Target className="h-5 w-5 text-primary" />
                National Curriculum objectives — {child.age <= 7 ? "KS1" : "KS2"}
              </h3>
              <div className="grid gap-4 sm:grid-cols-2">
                {child.curriculumObjectives.map((obj) => {
                  const pct = Math.round((obj.completed / obj.total) * 100);
                  return (
                    <div key={`${obj.stage}-${obj.subject}`} className="rounded-xl border border-gray-100 p-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="inline-flex items-center gap-1 rounded-full bg-primary-50 px-2.5 py-0.5 text-xs font-semibold text-primary">
                          {obj.stage}
                        </span>
                        <span className="text-xs font-bold text-gray-400">{obj.completed} met of {obj.total} tried</span>
                      </div>
                      <h4 className="text-sm font-semibold text-gray-900">{obj.subject}</h4>
                      <div className="mt-2 flex items-center gap-3">
                        <div className="flex-1 h-2 rounded-full bg-gray-100 overflow-hidden">
                          <div className="h-full rounded-full bg-gradient-to-r from-primary to-secondary" style={{ width: `${pct}%` }} />
                        </div>
                        <span className="text-sm font-bold text-primary">{pct}%</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>}

            {/* ── Recent Activity ── */}
            <section>
              <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                <Clock className="h-5 w-5 text-secondary" />
                Recent Lesson Activity
              </h3>
              <div className="space-y-2">
                {child.recentLessons.map((lesson, i) => (
                  <div key={`${lesson.topic}-${i}`} className="flex items-center gap-3 rounded-xl border border-gray-100 p-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gray-50 text-xl">
                      {lesson.emoji}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-gray-900 truncate">{lesson.topic}</p>
                      <p className="text-xs text-gray-400">{lesson.subject} · {lesson.timeAgo}</p>
                    </div>
                    <div className={`flex items-center gap-1 text-sm font-bold ${lesson.score >= 80 ? "text-emerald-600" : lesson.score >= 60 ? "text-amber-600" : "text-red-500"}`}>
                      {lesson.score}%
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* ── Recommendations ── */}
            {child.insights.nextSteps.length > 0 && (
              <section>
                <h3 className="text-lg font-bold text-gray-900 mb-4">Suggested next steps</h3>
                <ul className="space-y-3">
                  {child.insights.nextSteps.map((step) => (
                    <li key={step} className="rounded-xl border border-primary-100 bg-primary-50/20 p-4 text-sm text-gray-700">
                      {step}
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>

          {/* ── Footer ── */}
          <div className="border-t border-gray-100 p-6 sm:p-8 text-center text-xs text-gray-400">
            <p>Generated by KokoLearn.org — AI-powered tutoring aligned to the UK National Curriculum</p>
            <p className="mt-1">A brand of AiConsultancy.org.uk · <span className="underline">https://kokolearn.org</span></p>
          </div>
        </div>

        {/* ── Bottom CTA (for returning to dashboard) ── */}
        <div className="mt-6 text-center print:hidden">
          <Link href="/dashboard" className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-6 py-3 font-medium text-gray-600 hover:border-primary/30 hover:text-primary transition-all">
            <ArrowLeft className="h-4 w-4" />
            Back to Dashboard
          </Link>
        </div>
      </main>

      {/* ── Print Styles ── */}
      <style jsx global>{`
        @media print {
          body * { visibility: hidden; }
          .report-preview, .report-preview * { visibility: visible; }
          .report-preview { position: absolute; left: 0; top: 0; width: 100%; border: none !important; box-shadow: none !important; }
          .print\\:hidden { display: none !important; }
          .print\\:block { display: block !important; }
          @page { margin: 15mm; size: A4; }
        }
      `}</style>
    </div>
  );
}
