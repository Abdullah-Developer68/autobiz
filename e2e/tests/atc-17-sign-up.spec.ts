// ATC-17: a new founder signs up with terms consent and reaches the workspace dashboard.
import { expect, test } from "@playwright/test";
import { signUp, WORKSPACE_DASHBOARD_URL } from "../support/auth";

test.describe("ATC-17 sign-up with consent", () => {
  test("cannot create an account without accepting the terms", async ({ page }) => {
    await page.goto("/sign-up");
    await page.getByLabel("Full name").fill("No Consent");
    await page.getByLabel("Email").fill("no-consent@autobiz.test");
    await page.getByLabel("Password", { exact: true }).fill("E2e-Password-123!");
    await page.getByRole("button", { name: "Create account" }).click();

    await expect(page).toHaveURL(/\/sign-up/);
  });

  test("lands on the workspace dashboard after sign-up", async ({ page }) => {
    await signUp(page);

    await expect(page).toHaveURL(WORKSPACE_DASHBOARD_URL);
    await expect(page.getByRole("button", { name: "New project" })).toBeVisible();
  });
});
