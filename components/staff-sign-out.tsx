"use client";

export default function StaffSignOut() {
  return (
    <button
      type="button"
      onClick={async () => {
        await fetch("/api/access/logout", { method: "POST" });
        window.location.assign("/");
      }}
      className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-semibold text-gray-600 hover:border-primary/40 hover:text-primary-800"
    >
      Sign out
    </button>
  );
}
