"use client";

import { useState } from "react";

export type AccessCodeRow = {
  id: string;
  role: string;
  label: string;
  expiresAt: Date | string;
  maxUses: number;
  uses: number;
  revokedAt: Date | string | null;
  lastUsedAt: Date | string | null;
};

const inputClass = "w-full rounded-lg border border-gray-200 px-3 py-2";

function formatDate(value: Date | string | null): string {
  if (!value) return "-";
  const date = new Date(value);
  return isNaN(date.getTime())
    ? "-"
    : date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/London" });
}

export default function AccessManager({ initial }: { initial: AccessCodeRow[] }) {
  const [role, setRole] = useState("staff");
  const [label, setLabel] = useState("");
  const [expiresInDays, setExpiresInDays] = useState(7);
  const [maxUses, setMaxUses] = useState(1);
  const [newCode, setNewCode] = useState("");
  const [error, setError] = useState("");
  const [creating, setCreating] = useState(false);
  const [codes, setCodes] = useState(initial);
  const [now] = useState(() => Date.now());

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setError("");
    setNewCode("");
    try {
      const res = await fetch("/api/admin/access", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role, label, expiresInDays, maxUses }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.code) {
        setError(data?.error || "Could not create a code.");
        return;
      }
      setNewCode(data.code);
      setLabel("");
      const list = await fetch("/api/admin/access").then((r) => r.json()).catch(() => null);
      if (list?.codes) setCodes(list.codes);
    } catch {
      setError("Could not create a code.");
    } finally {
      setCreating(false);
    }
  }

  async function handleRevoke(id: string) {
    setError("");
    const res = await fetch("/api/admin/access/revoke", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    }).catch(() => null);
    if (!res?.ok) {
      setError("That code could not be revoked. Please try again.");
      return;
    }
    setCodes((list) => list.map((c) => (c.id === id ? { ...c, revokedAt: new Date().toISOString() } : c)));
  }

  function statusOf(c: AccessCodeRow): string {
    if (c.revokedAt) return "Revoked";
    if (new Date(c.expiresAt).getTime() < now) return "Expired";
    return c.uses >= c.maxUses ? "Used up" : "Active";
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleCreate} className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-bold text-gray-900">Issue a new access code</h2>
        <p className="mt-1 text-sm text-gray-600">Shown once. Send it to the person; it expires and can be revoked.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-4">
          <label className="text-sm">
            <span className="mb-1 block font-medium text-gray-700">Type</span>
            <select value={role} onChange={(e) => setRole(e.target.value)} className={inputClass}>
              <option value="staff">Staff</option>
              <option value="demo">Demo</option>
            </select>
          </label>
          <label className="text-sm">
            <span className="mb-1 block font-medium text-gray-700">Name / label</span>
            <input value={label} onChange={(e) => setLabel(e.target.value)} maxLength={80} placeholder="e.g. Sam (beta)" className={inputClass} />
          </label>
          <label className="text-sm">
            <span className="mb-1 block font-medium text-gray-700">Expires (days)</span>
            <input type="number" min={1} max={365} value={expiresInDays} onChange={(e) => setExpiresInDays(Number(e.target.value))} className={inputClass} />
          </label>
          <label className="text-sm">
            <span className="mb-1 block font-medium text-gray-700">Uses</span>
            <input type="number" min={1} max={1000} value={maxUses} onChange={(e) => setMaxUses(Number(e.target.value))} className={inputClass} />
          </label>
        </div>
        {error && <p role="alert" className="mt-3 text-sm text-red-600">{error}</p>}
        {newCode && (
          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">New code - copy it now</p>
            <p className="mt-1 font-mono text-2xl font-bold tracking-widest text-emerald-900">{newCode}</p>
            <button type="button" onClick={() => navigator.clipboard?.writeText(newCode)} className="mt-2 text-xs font-semibold text-emerald-700 underline">
              Copy
            </button>
          </div>
        )}
        <button type="submit" disabled={creating} className="mt-4 rounded-xl bg-primary-800 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-primary-900 disabled:opacity-50">
          {creating ? "Creating..." : "Create code"}
        </button>
      </form>

      <div className="overflow-x-auto rounded-2xl border border-gray-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-600">
            <tr>
              {["Type", "Label", "Uses", "Expires", "Last used", "Status", ""].map((heading) => (
                <th key={heading} className="px-4 py-3">{heading || <span className="sr-only">Actions</span>}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {codes.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-6 text-center text-gray-600">No codes issued yet.</td>
              </tr>
            )}
            {codes.map((c) => {
              const status = statusOf(c);
              return (
                <tr key={c.id} className="border-t border-gray-100">
                  <td className="px-4 py-3 capitalize">{c.role}</td>
                  <td className="px-4 py-3">{c.label || "-"}</td>
                  <td className="px-4 py-3">{c.uses}/{c.maxUses}</td>
                  <td className="px-4 py-3">{formatDate(c.expiresAt)}</td>
                  <td className="px-4 py-3">{formatDate(c.lastUsedAt)}</td>
                  <td className="px-4 py-3">{status}</td>
                  <td className="px-4 py-3 text-right">
                    {status === "Active" && (
                      <button type="button" onClick={() => handleRevoke(c.id)} className="text-xs font-semibold text-red-600 hover:underline">
                        Revoke
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
