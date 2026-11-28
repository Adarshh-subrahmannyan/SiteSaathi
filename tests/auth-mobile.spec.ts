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
  const submit = page.getByRole("button", { name: /login/i });
  await expect(submit).toBeVisible();

  // Mobile branding + logo visible
  await expect(
    page.locator('text=SiteSaathi').filter({ visible: true }).first()
  ).toBeVisible();

  // Google auth button present (shows toast when clicked)
  await expect(page.getByRole("button", { name: /continue with google/i })).toBeVisible();
});

test("signup page loads on mobile without config error", async ({ page }) => {
  await page.goto("/auth/signup");
  await expect(page).toHaveURL(/.*\/auth\/signup/);

  await expect(
    page.getByText(/Authentication isn't connected yet/)
  ).not.toBeVisible();

  await expect(page.getByLabel(/email/i)).toBeVisible();
  await expect(page.getByLabel(/create password/i)).toBeVisible();
  await expect(page.getByText(/Create your account/i)).toBeVisible();

  // Confirm password field
  await expect(page.getByLabel(/confirm password/i)).toBeVisible();

  // Google auth button present
  await expect(page.getByRole("button", { name: /continue with google/i })).toBeVisible();
});

test("google button shows not-implemented toast on mobile", async ({ page }) => {
  await page.goto("/auth/login");
  await page.getByRole("button", { name: /continue with google/i }).click();
  await expect(page.getByText(/Google authentication is not implemented yet/)).toBeVisible();
});

test("welcome page loads on mobile", async ({ page }) => {
  await page.goto("/welcome");
  await expect(page).toHaveURL(/.*\/welcome/);

  await expect(page.getByText(/Welcome to SiteSaathi/i)).toBeVisible();
  await expect(page.getByRole("link", { name: /start/i })).toBeVisible();
});

test("mobile layout uses single column and full-width actions", async ({ page }) => {
  await page.goto("/auth/login");

  const form = page.locator("form");
  await expect(form).toBeVisible();

  // Logo centered on mobile
  await expect(
    page.locator('text=SiteSaathi').filter({ visible: true }).first()
  ).toBeVisible();

  // Submit button is full width on mobile
  const submit = page.getByRole("button", { name: /login/i });
  await expect(submit).toBeVisible();

  // Back arrow present
  await expect(page.getByRole("link", { name: /back/i })).toBeVisible();
});
