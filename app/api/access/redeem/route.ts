import { NextResponse } from "next/server";
import { safeInternalPath } from "@/lib/plans";
import { redeemAccessCode } from "@/lib/portal/codes";
import { PORTAL_COOKIE, signPortal } from "@/lib/portal/token";
import { rateLimit } from "@/lib/security/rate-limit";

const MESSAGES = {
  invalid: "That access code is not recognised.",
  revoked: "That access code has been withdrawn.",
  expired: "That access code has expired. Ask the admin for a new one.",
  used: "That access code has already been used its full number of times.",
  unavailable: "Access codes are unavailable right now. Please try again shortly.",
};

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const code = typeof body?.code === "string" ? body.code : "";
  if (!code) return NextResponse.json({ error: "Enter an access code." }, { status: 400 });

  const ip = req.headers.get("cf-connecting-ip") ?? req.headers.get("x-forwarded-for") ?? "unknown";
  const limit = await rateLimit("access-code", ip, 20, 900);
  if (!limit.ok) {
    return NextResponse.json(
      { error: "Too many attempts. Please wait a few minutes and try again." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } }
    );
  }

  const result = await redeemAccessCode(code);
  if (!result.ok) return NextResponse.json({ error: MESSAGES[result.error] }, { status: 401 });

  const maxAge = result.role === "staff" ? 12 * 3600 : 4 * 3600;
  const redirect = safeInternalPath(typeof body?.next === "string" ? body.next : null) ?? (result.role === "staff" ? "/staff" : "/demo");
  const res = NextResponse.json({ ok: true, redirect, role: result.role });
  res.cookies.set(PORTAL_COOKIE, await signPortal(result.role, result.label, maxAge), {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge,
  });
  return res;
}
