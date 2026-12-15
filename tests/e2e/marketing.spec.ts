import { expect, test } from "@playwright/test";

test.describe("Marketing page", () => {
  test("renders Sign in link, how-it-works steps, and fits 360px and 1440px without horizontal scroll", async ({
    page,
  }) => {
    for (const viewport of [
      { width: 360, height: 640 },
      { width: 1440, height: 900 },
    ]) {
      await page.setViewportSize(viewport);
      await page.goto("/");

      const signInLink = page
        .locator('header a[href="/sign-in"]:visible')
        .first();
      await expect(signInLink).toBeVisible();
      await expect(signInLink).toHaveAttribute("href", "/sign-in");

      const box = await signInLink.boundingBox();
      expect(box).not.toBeNull();
      if (box) {
        expect(box.height).toBeGreaterThanOrEqual(44);
        expect(box.width).toBeGreaterThanOrEqual(44);
      }

      const stepTwo = page.getByRole("heading", {
        name: "Build one household order",
      });
      await stepTwo.scrollIntoViewIfNeeded();
      await expect(stepTwo).toBeVisible();

      const overflow = await page.evaluate(() => {
        return (
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth
        );
      });
      expect(overflow).toBe(false);
    }
  });

  test("landing CTA opens the lazily-rendered auth dialog without navigating", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");

    await expect(page.getByLabel("Email address")).toHaveCount(0);

    const createAccount = page
      .locator("header")
      .getByRole("link", { name: "Create account" });
    await createAccount.click();

    await expect(page).toHaveURL(/\/$/);
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();

    // Chrome cannot blur ::backdrop, so a normal overlay must carry the blur.
    const backdrop = page.locator(".auth-dialog-backdrop");
    await expect(backdrop).toBeVisible();
    const backdropFilter = await backdrop.evaluate(
      (element) => getComputedStyle(element).backdropFilter,
    );
    expect(backdropFilter).toContain("blur");

    await expect(dialog.getByText("Kitchen & Pantry")).toBeVisible();
    await expect(
      dialog.getByRole("heading", { name: "Create your account" }),
    ).toBeVisible();
    await expect(
      dialog.getByLabel("Email address", { exact: true }),
    ).toBeVisible();

    await dialog.getByRole("button", { name: "Sign in" }).click();
    await expect(
      dialog.getByRole("heading", { name: "Sign in to K&P" }),
    ).toBeVisible();

    await dialog.getByRole("button", { name: "Back to home" }).click();
    await expect(dialog).toBeHidden();
    await expect(page.locator(".auth-dialog-backdrop")).toHaveCount(0);
  });

  test("auth dialog locks the CTA until fields are valid and validates on blur", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");

    await page.locator("header").getByRole("link", { name: "Sign in" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();

    const submit = dialog.getByRole("button", {
      name: "Sign in",
      exact: true,
    });
    await expect(submit).toBeDisabled();

    const email = dialog.getByLabel("Email address", { exact: true });
    await email.fill("not-an-email");
    await email.blur();
    await expect(dialog.locator("#auth-email-error")).toHaveText(
      "Enter a valid email address.",
    );
    await expect(submit).toBeDisabled();

    await email.fill("household@example.com");
    await expect(dialog.locator("#auth-email-error")).toHaveCount(0);

    const password = dialog.getByLabel("Password", { exact: true });
    await password.fill("x");
    await expect(submit).toBeEnabled();
    await expect(page).toHaveURL(/\/$/);
  });
});
