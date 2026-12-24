// ── Portal pass ──
// A signed cookie given to someone who redeems a staff or demo access code.
// Runs in middleware as well as in API routes, so it only uses Web Crypto.

export const PORTAL_COOKIE = "kl_portal";

export type PortalRole = "staff" | "demo" | "admin";
export type PortalPass = { r: PortalRole; exp: number; l?: string };

/** No fallback: a default secret in a public repository could be used to forge a pass. */
export function portalSecret(): string {
  const secret = process.env.PORTAL_SECRET || process.env.AUTH_SECRET || process.env.BETTER_AUTH_SECRET;
  if (!secret) throw new Error("Portal secret is not configured");
  return secret;
}

function toBase64Url(bytes: Uint8Array): string {
  let text = "";
  for (const byte of bytes) text += String.fromCharCode(byte);
  return btoa(text).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(value: string): Uint8Array {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const text = atob(base64 + "=".repeat((4 - (base64.length % 4)) % 4));
  return Uint8Array.from(text, (char) => char.charCodeAt(0));
}

async function sign(value: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(portalSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  return toBase64Url(new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value))));
}

export async function signPortal(role: PortalRole, label: string, maxAgeSeconds = 43200): Promise<string> {
  const pass: PortalPass = {
    r: role,
    exp: Math.floor(Date.now() / 1000) + maxAgeSeconds,
    ...(label ? { l: label } : {}),
  };
  const payload = toBase64Url(new TextEncoder().encode(JSON.stringify(pass)));
  return `${payload}.${await sign(payload)}`;
}

export async function verifyPortal(token: string | null | undefined): Promise<PortalPass | null> {
  const [payload, signature, extra] = (token ?? "").split(".");
  if (!payload || !signature || extra !== undefined) return null;
  try {
    const expected = await sign(payload);
    if (expected.length !== signature.length) return null;
    let difference = 0;
    for (let i = 0; i < expected.length; i++) difference |= expected.charCodeAt(i) ^ signature.charCodeAt(i);
    if (difference !== 0) return null;

    const pass = JSON.parse(new TextDecoder().decode(fromBase64Url(payload))) as PortalPass;
    if (!pass?.r || typeof pass.exp !== "number" || pass.exp < Math.floor(Date.now() / 1000)) return null;
    return pass;
  } catch {
    return null;
  }
}

/** Which pages a pass opens. An admin pass opens both areas. */
export function portalAllows(pass: PortalPass | null, pathname: string): boolean {
  if (!pass) return false;
  if (pass.r === "admin") return true;
  return pathname.startsWith("/staff") ? pass.r === "staff" : pass.r === "demo";
}
