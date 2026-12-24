import { initAuth } from "@/lib/auth/server";
import { isAdminEmail } from "@/lib/entitlements";

/** The signed-in admin's email address, or null for everyone else. */
export async function getAdminEmail(headers: Headers): Promise<string | null> {
  try {
    const auth = await initAuth();
    const session = await auth.api.getSession({ headers });
    const email = (session?.user?.email ?? "").toLowerCase();
    return isAdminEmail(email) ? email : null;
  } catch {
    return null;
  }
}
