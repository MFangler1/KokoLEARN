import { NextResponse } from "next/server";
import { getAdminEmail } from "@/lib/auth/admin";
import { revokeAccessCode } from "@/lib/portal/codes";

export async function POST(req: Request) {
  if (!(await getAdminEmail(req.headers))) return NextResponse.json({ error: "Not authorised." }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const id = typeof body?.id === "string" ? body.id : "";
  if (!id) return NextResponse.json({ error: "Missing id." }, { status: 400 });
  await revokeAccessCode(id);
  return NextResponse.json({ ok: true });
}
