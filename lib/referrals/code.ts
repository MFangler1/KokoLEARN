// Return a stable, opaque code: simultaneous requests from the same user
// compute the same code without exposing a prefix of their account identifier.
export async function referralCodeForUser(userId: string) {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("kokolearn-referral:" + userId));
  return Array.from(new Uint8Array(hash).slice(0, 10), byte => byte.toString(16).padStart(2, "0")).join("").toUpperCase();
}
