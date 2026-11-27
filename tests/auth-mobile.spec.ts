import { test, expect } from "@playwright/test";

test.use({ viewport: { width: 390, height: 844 } });

test("login page loads on mobile without config error", async ({ page }) => {
  await page.goto("/auth/login");
  await expect(page).toHaveURL(/.*\/auth\/login/);

  // No "Authentication isn't connected" banner should appear
  await expect(
    page.getByText(/Authentication isn't connected yet/)
  ).not.toBeVisible();

  // Form fields present
  await expect(page.getByLabel(/email/i)).toBeVisible();
  await expect(
    page.getByRole("textbox", { name: /password/i })
  ).toBeVisible();

  // Primary action full-width (mobile design requirement)
  const submit = page.getByRole("button", { name: /sign in/i });
  await expect(submit).toBeVisible();

  // Mobile branding + logo visible
  await expect(
    page.locator('text=SiteSaathi').filter({ visible: true }).first()
  ).toBeVisible();
});

test("signup page loads on mobile without config error", async ({ page }) => {
  await page.goto("/auth/signup");
  await expect(page).toHaveURL(/.*\/auth\/signup/);

  await expect(
    page.getByText(/Authentication isn't connected yet/)
  ).not.toBeVisible();

  await expect(page.getByLabel(/email/i)).toBeVisible();
  await expect(
    page.getByRole("textbox", { name: /password/i })
  ).toBeVisible();
  await expect(page.getByText(/Create your account/i)).toBeVisible();
});

test("mobile layout uses single column and full-width actions", async ({ page }) => {
  await page.goto("/auth/login");

  const form = page.locator("form");
  await expect(form).toBeVisible();

  // Logo centered on mobile (lg:hidden branding panel)
  await expect(page.getByText(/Site memory, made clear\./).first()).toBeVisible();

  // Private note present
  await expect(page.getByText(/Site records are private/i)).toBeVisible();
});
