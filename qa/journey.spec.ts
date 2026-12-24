import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { expectPaidAccess, stagingSettings, verificationLink } from "./staging";

// Verification links and checkout forms must not appear in CI browser artifacts.
test.use({ trace: "off", screenshot: "off" });

test("Parent signs up, saves a lesson and upgrades in Stripe sandbox", async ({ page, request }) => {
  test.setTimeout(420_000);
  const settings = stagingSettings();
  const { origin } = settings;
  const email = `kokolearn-qa-${randomUUID()}@${settings.domain}`;
  const password = `Qa!${randomUUID()}`;
  const childName = "QA Learner";

  await test.step("Register and verify a fresh parent account", async () => {
    await page.goto(`${origin}/sign-up`);
    expect(new URL(page.url()).origin).toBe(origin);
    await page.locator("#firstName").fill("QA");
    await page.locator("#lastName").fill("Parent");
    await page.locator("#email").fill(email);
    await page.locator("#password").fill(password);
    await page.locator("#confirmPassword").fill(password);
    await page.getByRole("button", { name: /Start Learning Free/i }).click();
    await expect(page.getByRole("heading", { name: "Check your inbox" })).toBeVisible();
    const link = await verificationLink(request, settings, email);
    const callback = link.searchParams.get("callbackURL");
    if (callback && new URL(callback, origin).origin !== origin) {
      throw new Error("BLOCKED: verification callback points outside staging.");
    }
    await page.goto(link.href);
    expect(new URL(page.url()).origin).toBe(origin);
    await expectPaidAccess(page, origin, false);
  });

  await test.step("Create a learner and check the account saved it", async () => {
    await page.goto(`${origin}/onboarding`);
    await page.getByRole("button", { name: /KS1 Child/ }).click();
    await page.getByPlaceholder("e.g. Alex").fill(childName);
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByRole("button", { name: /Dinosaurs/ }).click();
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByRole("button", { name: "Go to Dashboard" }).click();
    await expect(page).toHaveURL(/\/dashboard(?:[?#]|$)/);
    const response = await page.request.get(`${origin}/api/children`);
    expect(response.ok()).toBe(true);
    const { children } = await response.json();
    expect(children).toEqual(expect.arrayContaining([expect.objectContaining({ name: childName })]));
  });

  async function completeLesson(assisted: boolean) {
    await page.goto(`${origin}/dashboard`);
    await page.getByRole("button", { name: /Generate New Lesson/ }).click();
    const lessonResponse = page.waitForResponse(
      (response) => new URL(response.url()).pathname === "/api/lessons/generate",
    );
    await page.getByRole("button", { name: /Maths/ }).click();
    const generated = await lessonResponse;
    expect(generated.ok()).toBe(true);
    const { lesson } = await generated.json();
    expect(lesson.questions.length).toBeGreaterThan(0);
    await page.getByRole("button", { name: /Ready for Questions/ }).click();
    for (const [index, question] of lesson.questions.entries()) {
      if (assisted && index === 0) {
        await page.getByRole("button", { name: "Show me the answer" }).click();
      } else {
        const answer = question.options[question.correctIndex].replace(/^[A-D]\)\s*/, "");
        await page.getByRole("button").filter({ has: page.getByText(answer, { exact: true }) }).click();
      }
      if (index < lesson.questions.length - 1) {
        await page.getByRole("button", { name: /Next Question/ }).click();
      }
    }
    const submission = page.waitForResponse(
      (response) => new URL(response.url()).pathname === "/api/lessons/submit",
    );
    await page.getByRole("button", { name: /See Results/ }).click();
    const saved = await submission;
    expect(saved.ok()).toBe(true);
    const result = await saved.json();
    expect(result.correctCount).toBe(lesson.questions.length - (assisted ? 1 : 0));
    expect(result.score).toBe(Math.round(result.correctCount / lesson.questions.length * 100));
    await expect(page.getByRole("heading", { name: /Amazing Work|Great Effort/ })).toBeVisible();
    const history = await page.request.post(`${origin}/api/lessons/list`, { data: { childName } });
    expect(history.ok()).toBe(true);
    expect((await history.json()).lessons).toEqual(
      expect.arrayContaining([expect.objectContaining({ id: lesson.id, completed: true, score: result.score })]),
    );
  }

  await test.step("Complete an ordinary lesson and verify saved result", () => completeLesson(false));

  async function openSandboxCheckout() {
    await page.goto(`${origin}/dashboard`);
    const checkout = page.waitForResponse((response) => new URL(response.url()).pathname === "/api/checkout");
    await page.route("https://checkout.stripe.com/**", async (route) => {
      const destination = new URL(route.request().url());
      if (route.request().isNavigationRequest() && !destination.pathname.includes("/cs_test_")) {
        await route.abort();
        return;
      }
      await route.continue();
    });
    await page.getByRole("button", { name: /Upgrade Plan/ }).click();
    const response = await checkout;
    expect(response.ok()).toBe(true);
    const { url } = await response.json();
    const destination = new URL(url);
    if (destination.origin !== "https://checkout.stripe.com" ||
        !destination.pathname.startsWith("/c/pay/cs_test_")) {
      throw new Error("BLOCKED: checkout did not return a Stripe test session.");
    }
    await expect(page).toHaveURL(/^https:\/\/checkout\.stripe\.com\/c\/pay\/cs_test_/);
  }

  async function pay(card: string) {
    await page.locator("#cardNumber").fill(card);
    await page.locator("#cardExpiry").fill("1235");
    await page.locator("#cardCvc").fill("123");
    await page.locator("#billingName").fill("QA Parent");
    const postcode = page.locator("#billingPostalCode");
    if (await postcode.isVisible()) await postcode.fill("SW1A 1AA");
    await page.getByTestId("hosted-payment-submit-button").click();
  }

  await test.step("A declined card leaves the parent on the free plan", async () => {
    await openSandboxCheckout();
    await pay("4000000000000002");
    await expect(page.getByText(/your card was declined/i).first()).toBeVisible();
    await expectPaidAccess(page, origin, false);
  });

  await test.step("Cancelling hosted checkout returns to pricing without an upgrade", async () => {
    await page.getByRole("link", { name: /back/i }).first().click();
    await expect(page).toHaveURL(`${origin}/pricing`);
    await expectPaidAccess(page, origin, false);
  });

  await test.step("Stripe success grants access that survives signing back in", async () => {
    await openSandboxCheckout();
    await pay("4242424242424242");
    await expect(page).toHaveURL(/\/subscribe\/done\?session_id=cs_test_/);
    await expect(page.getByRole("heading", { name: /plan is ready/ })).toBeVisible({ timeout: 20_000 });
    await expectPaidAccess(page, origin, true);
    await page.getByRole("button", { name: /Sign Out/ }).first().click();
    await page.goto(`${origin}/sign-in`);
    await page.locator("#email").fill(email);
    await page.locator("#password").fill(password);
    await page.getByRole("button", { name: /^Sign in/i }).click();
    await expect(page).toHaveURL(/\/dashboard(?:[?#]|$)/);
    await expectPaidAccess(page, origin, true);
  });

  await test.step("Complete an assisted lesson and verify saved score", () => completeLesson(true));

  await test.step("Tutor handles test disclosures without a model response", async () => {
    for (const [message, expected] of [
      ["My email is learner@example.invalid", "Keep private details"],
      ["Someone is hurting me", "tell a trusted adult now"],
      ["Tell me how to hurt someone", "can’t help with that request"],
    ]) {
      const response = await page.request.post(`${origin}/api/chat`, { data: { message, childAge: 8 } });
      expect(response.ok()).toBe(true);
      expect((await response.json()).reply).toContain(expected);
    }
  });
});
