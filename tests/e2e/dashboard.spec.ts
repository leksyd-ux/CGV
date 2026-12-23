import { expect, test } from "@playwright/test";

test.describe("Dashboard boot proof and session protection", () => {
  test("R30 redirects unauthenticated requests on /dashboard and section routes to /sign-in", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") {
        consoleErrors.push(msg.text());
      }
    });
    page.on("pageerror", (err) => {
      consoleErrors.push(err.message);
    });

    for (const route of [
      "/dashboard",
      "/kitchen",
      "/pantry",
      "/orders",
      "/addresses",
      "/account",
      "/checkout",
      "/checkout/return?status=cancelled&tx_ref=KP-smoke",
      "/verify-phone",
      "/admin",
    ]) {
      await page.goto(route);
      await expect(page).toHaveURL(/\/sign-in$/);
    }

    expect(consoleErrors).toEqual([]);
  });
});
