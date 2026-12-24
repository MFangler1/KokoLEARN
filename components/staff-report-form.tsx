"use client";

import { useState } from "react";

const AREAS = ["Lesson flow", "Sign-in / accounts", "Reports", "Payments", "Admin", "Visual / layout", "Performance", "Other"];
const inputClass = "w-full rounded-lg border border-gray-200 px-3 py-2";
const labelClass = "mb-1 block font-medium text-gray-700";

export default function StaffReportForm() {
  const [area, setArea] = useState(AREAS[0]);
  const [severity, setSeverity] = useState("normal");
  const [title, setTitle] = useState("");
  const [details, setDetails] = useState("");
  const [pageUrl, setPageUrl] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [message, setMessage] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("sending");
    setMessage("");
    try {
      const res = await fetch("/api/staff/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ area, severity, title, details, pageUrl }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStatus("error");
        setMessage(data?.error || "Could not send that report.");
        return;
      }
      setStatus("sent");
      setMessage("Report sent to the admin.");
      setTitle("");
      setDetails("");
      setPageUrl("");
    } catch {
      setStatus("error");
      setMessage("Could not send that report.");
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-bold text-gray-900">Report an issue</h2>
      <p className="text-sm text-gray-600">Anything technical, visual or confusing. It goes straight to Mark with the page you were on.</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm">
          <span className={labelClass}>Area</span>
          <select value={area} onChange={(e) => setArea(e.target.value)} className={inputClass}>
            {AREAS.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
        </label>
        <label className="block text-sm">
          <span className={labelClass}>Severity</span>
          <select value={severity} onChange={(e) => setSeverity(e.target.value)} className={inputClass}>
            <option value="low">Low - cosmetic</option>
            <option value="normal">Normal</option>
            <option value="high">High - blocks testing</option>
            <option value="blocker">Blocker - site unusable</option>
          </select>
        </label>
      </div>
      <label className="block text-sm">
        <span className={labelClass}>Short title</span>
        <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={160} placeholder="e.g. Sign-in button does nothing on iPad" className={inputClass} />
      </label>
      <label className="block text-sm">
        <span className={labelClass}>Details</span>
        <textarea value={details} onChange={(e) => setDetails(e.target.value)} rows={5} maxLength={4000} placeholder="What did you do, what did you expect, what happened?" className={inputClass} />
      </label>
      <label className="block text-sm">
        <span className={labelClass}>Page URL (optional)</span>
        <input value={pageUrl} onChange={(e) => setPageUrl(e.target.value)} placeholder="https://kokolearn.org/..." className={inputClass} />
      </label>
      {message && <p role="status" className={`text-sm ${status === "error" ? "text-red-600" : "text-emerald-700"}`}>{message}</p>}
      <button type="submit" disabled={status === "sending" || !title.trim() || !details.trim()} className="rounded-xl bg-primary-800 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-primary-900 disabled:opacity-50">
        {status === "sending" ? "Sending..." : "Send report"}
      </button>
    </form>
  );
}
