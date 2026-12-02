import { expect, type APIRequestContext, type Page } from "@playwright/test";

export function stagingSettings() {
  if (process.env.QA_RUN_STAGING !== "true") {
    throw new Error("BLOCKED: isolated staging has not been enabled.");
  }
  const names = ["QA_STAGING_URL", "QA_MAILPIT_URL", "QA_MAILPIT_AUTH", "QA_INBOX_DOMAIN"] as const;
  const missing = names.filter((name) => !process.env[name]);
  if (missing.length) {
    throw new Error(`BLOCKED: missing staging settings: ${missing.join(", ")}`);
  }
  const origin = new URL(process.env.QA_STAGING_URL!);
  const inbox = new URL(process.env.QA_MAILPIT_URL!);
  if (origin.protocol !== "https:" || inbox.protocol !== "https:" ||
      !origin.hostname.startsWith("kokolearn-staging.") ||
      origin.hostname.endsWith(".kokolearn.org") ||
      origin.username || origin.password || inbox.username || inbox.password) {
    throw new Error("BLOCKED: configure the isolated kokolearn-staging HTTPS host and a secure inbox.");
  }
  return { origin: origin.origin, inbox: inbox.origin, domain: process.env.QA_INBOX_DOMAIN! };
}

export async function verificationLink(
  request: APIRequestContext, settings: ReturnType<typeof stagingSettings>, email: string,
) {
  const options = {
    headers: { Authorization: `Basic ${Buffer.from(process.env.QA_MAILPIT_AUTH!).toString("base64")}` },
    maxRedirects: 0,
    timeout: 10_000,
  };
  let link: URL | undefined;
  await expect.poll(async () => {
    const search = new URL("/api/v1/search", settings.inbox);
    search.searchParams.set("query", `to:${email}`);
    const response = await request.get(search.href, options);
    if (!response.ok()) return false;
    const { messages = [] } = await response.json();
    for (const message of messages) {
      const detail = await request.get(
        `${settings.inbox}/api/v1/message/${encodeURIComponent(message.ID)}`, options,
      );
      if (!detail.ok()) continue;
      const { Text } = await detail.json();
      const urls = String(Text ?? "").match(/https:\/\/[^\s<>"']+/g) ?? [];
      for (const candidate of urls) {
        const url = new URL(candidate);
        if (url.origin === settings.origin && url.pathname === "/api/auth/verify-email") {
          link = url;
          return true;
        }
      }
    }
    return false;
  }, { timeout: 60_000, message: "Verification email with a staging link arrives" }).toBe(true);
  return link!;
}

export async function expectPaidAccess(page: Page, origin: string, expected: boolean) {
  await expect.poll(async () => {
    const response = await page.request.get(`${origin}/api/subscription/status`);
    return response.ok() ? (await response.json()).isPremium : undefined;
  }, { timeout: 30_000 }).toBe(expected);
}
