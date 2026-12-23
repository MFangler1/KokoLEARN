// ── Staff and demo access codes ──
// Only a hash of each code is stored, so a code can be shown once and never again.

import { and, eq, isNull, lt, sql } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { accessCodes } from "@/lib/db/schema";
import { portalSecret } from "@/lib/portal/token";

// No I, L, O, 0 or 1: they are easy to misread.
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

async function hashCode(code: string): Promise<string> {
  const value = `${code.toUpperCase().replace(/[^A-Z2-9]/g, "")}|${portalSecret()}`;
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function newCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  const chars = Array.from(bytes, (byte) => ALPHABET[byte % ALPHABET.length]).join("");
  return `${chars.slice(0, 4)}-${chars.slice(4, 8)}-${chars.slice(8)}`;
}

export async function createAccessCode(input: {
  role: "staff" | "demo";
  label?: string;
  expiresInDays?: number;
  maxUses?: number;
  createdBy?: string;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const code = newCode();
  const now = new Date();
  const days = Math.max(1, Math.min(365, input.expiresInDays ?? 7));
  const row = {
    id: crypto.randomUUID(),
    role: input.role,
    label: input.label?.slice(0, 80) ?? "",
    codeHash: await hashCode(code),
    expiresAt: new Date(now.getTime() + days * 86400000),
    maxUses: Math.max(1, Math.min(1000, input.maxUses ?? 1)),
    uses: 0,
    createdAt: now,
    createdBy: input.createdBy ?? "admin",
    revokedAt: null,
    lastUsedAt: null,
  };
  await db.insert(accessCodes).values(row);
  return { code, row };
}

export type RedeemResult =
  | { ok: true; role: "staff" | "demo"; label: string }
  | { ok: false; error: "unavailable" | "invalid" | "revoked" | "expired" | "used" };

export async function redeemAccessCode(code: string): Promise<RedeemResult> {
  const db = await getDb();
  if (!db) return { ok: false, error: "unavailable" };
  const row = await db.select().from(accessCodes).where(eq(accessCodes.codeHash, await hashCode(code))).get();
  if (!row) return { ok: false, error: "invalid" };
  if (row.revokedAt) return { ok: false, error: "revoked" };
  if (row.expiresAt.getTime() < Date.now()) return { ok: false, error: "expired" };

  // Counted in the database so two people can't share the last use.
  const used = await db
    .update(accessCodes)
    .set({ uses: sql`${accessCodes.uses} + 1`, lastUsedAt: new Date() })
    .where(and(eq(accessCodes.id, row.id), isNull(accessCodes.revokedAt), lt(accessCodes.uses, accessCodes.maxUses)))
    .returning({ id: accessCodes.id });
  if (!used.length) return { ok: false, error: "used" };
  return { ok: true, role: row.role === "staff" ? "staff" : "demo", label: row.label };
}

/** Everything the admin screen shows. The hash is left out. */
export async function listAccessCodes() {
  const db = await getDb();
  if (!db) return [];
  return db
    .select({
      id: accessCodes.id,
      role: accessCodes.role,
      label: accessCodes.label,
      expiresAt: accessCodes.expiresAt,
      maxUses: accessCodes.maxUses,
      uses: accessCodes.uses,
      revokedAt: accessCodes.revokedAt,
      lastUsedAt: accessCodes.lastUsedAt,
      createdAt: accessCodes.createdAt,
    })
    .from(accessCodes)
    .orderBy(accessCodes.createdAt);
}

export async function revokeAccessCode(id: string): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  await db.update(accessCodes).set({ revokedAt: new Date() }).where(eq(accessCodes.id, id));
}
