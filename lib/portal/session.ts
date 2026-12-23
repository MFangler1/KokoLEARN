import { cookies } from "next/headers";
import { PORTAL_COOKIE, verifyPortal, type PortalPass } from "@/lib/portal/token";

/** The staff or demo pass held by the current visitor, if it is still valid. */
export async function getPortal(): Promise<PortalPass | null> {
  return verifyPortal((await cookies()).get(PORTAL_COOKIE)?.value);
}
