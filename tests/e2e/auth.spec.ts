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
      await expect(page.getByLabel("Email")).toBeVisible();
      await expect(page.getByLabel("Password")).toBeVisible();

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
});
