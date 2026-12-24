import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const origin = process.env.QA_TEST_CANDIDATE === "true"
  ? "http://127.0.0.1:3100"
  : process.env.QA_PUBLIC_URL || "https://kokolearn.org";
const pages = [
  "/", "/pricing", "/sign-up", "/sign-in", "/curriculum", "/blog",
  "/for-organisations", "/what-parents-see", "/legal/privacy",
  "/legal/cookies", "/legal/terms", "/legal/refund", "/legal/child-safety",
];

for (const path of pages) {
  test(`Public page loads: ${path}`, async ({ page }) => {
    const url = new URL(path, origin);
    const response = await page.goto(url.href);
    expect(response?.ok()).toBe(true);
    expect(new URL(page.url()).pathname).toBe(path);
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
  });
}

for (const path of ["/demo", "/staff"]) {
  test(`${path} asks for an access code`, async ({ page }) => {
    const response = await page.goto(new URL(path, origin).href);
    expect(response?.ok()).toBe(true);
    const destination = new URL(page.url());
    expect(destination.origin).toBe(new URL(origin).origin);
    expect(destination.pathname).toBe("/access");
    expect(destination.searchParams.get("next")).toBe(path);
    await expect(page.getByRole("heading", { name: "Access code" })).toBeVisible();
  });
}

test("Feedback form loads and asks for missing answers", async ({ page }) => {
  await page.goto(new URL("/feedback", origin).href);
  await page.getByRole("button", { name: "Send my feedback" }).click();
  await expect(page.getByText("Please answer: Was our website easy to understand?")).toBeVisible();
});

test("Trial link opens signup with required parent fields", async ({ page }) => {
  await page.goto(new URL("/pricing", origin).href);
  await page.getByRole("link", { name: "Start Free Trial", exact: true }).first().click();
  await expect(page).toHaveURL(/\/sign-up(?:[?#]|$)/);
  for (const field of ["firstName", "lastName", "email", "password", "confirmPassword"]) {
    await expect(page.locator(`#${field}`)).toBeVisible();
  }
});

for (const path of ["/", "/sign-up", "/access", "/feedback"]) {
  test(`Automated accessibility: ${path}`, async ({ page }, info) => {
    await page.goto(new URL(path, origin).href);
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    const findings = violations.map(({ id, impact, nodes }) => ({
      id, impact, elements: nodes.map(({ target }) => target),
    }));
    await info.attach("accessibility-findings", {
      body: JSON.stringify(findings, null, 2),
      contentType: "application/json",
    });
    expect(findings).toEqual([]);
  });
}

for (const [plan, name, price] of [["premium", "Premium", "£9.99"], ["family", "Family", "£19.99"]]) {
  test(`Subscribe button keeps the ${name} plan through signup`, async ({ page }) => {
    await page.goto(new URL("/pricing", origin).href);
    await page.locator(`a[href="/sign-up?plan=${plan}"]`).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(`Subscribe to ${name}`);
    await expect(page.getByText(`${price} per month.`)).toBeVisible();

    // A signed-out parent is asked to sign in and keeps the plan.
    await page.goto(new URL(`/subscribe?plan=${plan}`, origin).href);
    const destination = new URL(page.url());
    expect(destination.pathname).toBe("/sign-in");
    expect(destination.searchParams.get("redirect")).toBe(`/subscribe?plan=${plan}`);
  });
}

test("Unknown pages offer a way back", async ({ page }) => {
  const response = await page.goto(new URL("/this-page-does-not-exist", origin).href);
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("link", { name: "Go to the home page" })).toBeVisible();
});
