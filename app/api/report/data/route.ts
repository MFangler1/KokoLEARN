import { NextResponse } from "next/server";
import { initAuth } from "@/lib/auth/server";
import { buildReport } from "@/lib/report/build-report";

export async function POST(req: Request) {
  try {
    const auth = await initAuth();
    const session = await auth.api.getSession({ headers: req.headers });
    if (!session?.user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    const body = await req.json().catch(() => ({}));
    const childName = typeof body?.childName === "string" ? body.childName : undefined;
    return NextResponse.json(await buildReport(session.user.id, childName));
  } catch (error) {
    console.error("Report data error:", error);
    return NextResponse.json({ error: "Failed to load report" }, { status: 500 });
  }
}
