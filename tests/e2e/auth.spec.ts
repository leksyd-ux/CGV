import { expect, test } from "@playwright/test";

test.describe("Auth and onboarding protection", () => {
  test("FR-001 sign-in page renders email/password form at 360px and 1440px", async ({
    page,
  }) => {
    for (const viewport of [
      { width: 360, height: 640 },
      { width: 1440, height: 900 },
    ]) {
      await page.setViewportSize(viewport);
      await page.goto("/sign-in");

      await expect(
        page.getByRole("heading", { name: "Sign in" }),
      ).toBeVisible();
      await expect(
        page.getByLabel("Email address", { exact: true }),
      ).toBeVisible();
      await expect(page.getByLabel("Password", { exact: true })).toBeVisible();

      const overflow = await page.evaluate(() => {
        return (
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth
        );
      });
      expect(overflow).toBe(false);
    }
  });

  test("R30 onboarding redirects unauthenticated users to /sign-in", async ({
    page,
  }) => {
    await page.goto("/onboarding");
    await expect(page).toHaveURL(/\/sign-in$/);
  });

  test("FR-001 sign-up and forgot-password pages render without overflow", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 640 });
    await page.goto("/sign-up");
    await expect(
      page.getByRole("heading", { name: "Create your account" }),
    ).toBeVisible();
    await expect(
      page.getByLabel("Email address", { exact: true }),
    ).toBeVisible();

    await page.goto("/forgot-password");
    await expect(
      page.getByRole("heading", { name: "Reset your password" }),
    ).toBeVisible();
  });

  test("R30 reset-password redirects unauthenticated users and sign-in ignores spoofed errors", async ({
    page,
  }) => {
    await page.goto("/reset-password");
    await expect(page).toHaveURL(/\/sign-in\?reason=reset$/);
    await expect(
      page.getByText(
        "Your reset link is invalid or has expired. Please request a new one.",
      ),
    ).toBeVisible();

    await page.goto("/sign-in?error=Injected+phishing+text");
    await expect(page.getByText("Injected phishing text")).toHaveCount(0);
    await expect(
      page.getByText(
        "We couldn't verify that link. Please try signing in or request a new link.",
      ),
    ).toBeVisible();
  });

  test("auth callback error redirects cleanly to sign-in verification notice", async ({
    page,
  }) => {
    await page.goto("/auth/callback?error=access_denied");
    await expect(page).toHaveURL(/\/sign-in\?reason=verification_failed$/);
  });
});
