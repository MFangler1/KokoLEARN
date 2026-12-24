import { NextResponse } from "next/server";
import { getAdminEmail } from "@/lib/auth/admin";
import { createAccessCode, listAccessCodes } from "@/lib/portal/codes";

export async function GET(req: Request) {
  if (!(await getAdminEmail(req.headers))) return NextResponse.json({ error: "Not authorised." }, { status: 401 });
  return NextResponse.json({ codes: await listAccessCodes() });
}

export async function POST(req: Request) {
  const admin = await getAdminEmail(req.headers);
  if (!admin) return NextResponse.json({ error: "Not authorised." }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const role = body?.role === "demo" ? "demo" : "staff";
  const label = typeof body?.label === "string" ? body.label : "";
  const expiresInDays = Number(body?.expiresInDays) || 7;
  const maxUses = Number(body?.maxUses) || 1;
  const { code } = await createAccessCode({ role, label, expiresInDays, maxUses, createdBy: admin });
  return NextResponse.json({ ok: true, code, expiresInDays, maxUses, role });
}
