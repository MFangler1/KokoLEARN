import { type NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { PORTAL_COOKIE, portalAllows, verifyPortal } from "@/lib/portal/token";
import { parsePlan, safeInternalPath, subscribePath } from "@/lib/plans";

// Better Auth session cookie name(s)
// On Cloudflare Workers (HTTPS), Better Auth uses the __Secure- prefix
const SESSION_COOKIE = "__Secure-better-auth.session_token";
const SESSION_COOKIE_FALLBACK = "better-auth.session_token";

function hasSessionCookie(request: NextRequest): boolean {
  const cookies = request.headers.get("cookie") || "";
  return cookies.includes(SESSION_COOKIE) || cookies.includes(SESSION_COOKIE_FALLBACK);
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const protectedPaths = ["/dashboard", "/onboarding", "/lessons", "/subscribe"];
  const authPaths = ["/sign-in", "/sign-up"];

  const isProtected = protectedPaths.some((p) => pathname.startsWith(p));
  const isAuthPage = authPaths.some((p) => pathname.startsWith(p));

  if (isProtected) {
    if (!hasSessionCookie(request)) {
      const url = request.nextUrl.clone();
      url.pathname = "/sign-in";
      url.search = "";
      // Keep the query too, so /subscribe?plan=family still knows the plan.
      url.searchParams.set("redirect", request.nextUrl.pathname + request.nextUrl.search);
      return NextResponse.redirect(url);
    }
  }

  if (isAuthPage) {
    if (hasSessionCookie(request)) {
      // Already signed in: carry on to the plan or page they asked for.
      const plan = parsePlan(request.nextUrl.searchParams.get("plan"));
      const destination = plan
        ? subscribePath(plan)
        : safeInternalPath(request.nextUrl.searchParams.get("redirect")) ?? "/dashboard";
      return NextResponse.redirect(new URL(destination, request.url));
    }
  }

  // The staff area and the demo need a pass from /access.
  if (["/staff", "/demo"].some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    const pass = await verifyPortal(request.cookies.get(PORTAL_COOKIE)?.value);
    if (!portalAllows(pass, pathname)) {
      const url = request.nextUrl.clone();
      url.pathname = "/access";
      url.search = "";
      url.searchParams.set("next", pathname);
      return NextResponse.redirect(url);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/onboarding/:path*",
    "/lessons/:path*",
    "/subscribe",
    "/staff",
    "/staff/:path*",
    "/demo",
    "/demo/:path*",
    "/sign-in",
    "/sign-up",
  ],
};
