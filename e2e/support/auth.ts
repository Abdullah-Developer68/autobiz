// Shared e2e steps: unique test users and the sign-up flow (selector contract in e2e/README.md).
import { expect, type Page } from "@playwright/test";

export const TEST_PASSWORD = "E2e-Password-123!";

// Each run gets a fresh email so tests can share the database.
export function uniqueEmail(prefix = "e2e"): string {
  const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  return `${prefix}+${stamp}@autobiz.test`;
}

// The workspace dashboard lives at /w/:workspaceSlug.
export const WORKSPACE_DASHBOARD_URL = /\/w\/[^/]+\/?$/;

export async function signUp(page: Page, email = uniqueEmail()): Promise<string> {
  await page.goto("/sign-up");
  await page.getByLabel("Full name").fill("E2E Founder");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(TEST_PASSWORD);
  await page
    .getByRole("checkbox", { name: "I agree to the Terms of Service and Privacy Policy" })
    .check();
  await page.getByRole("button", { name: "Create account" }).click();

  await completeOnboardingIfShown(page);
  await expect(page).toHaveURL(WORKSPACE_DASHBOARD_URL);
  return email;
}

// If the app asks for a first workspace after sign-up, create one.
async function completeOnboardingIfShown(page: Page): Promise<void> {
  const workspaceName = page.getByLabel("Workspace name");
  const outcome = await Promise.race([
    page.waitForURL(WORKSPACE_DASHBOARD_URL).then(() => "dashboard" as const),
    workspaceName.waitFor({ state: "visible" }).then(() => "onboarding" as const),
  ]);
  if (outcome === "onboarding") {
    await workspaceName.fill("E2E Workspace");
    await page.getByRole("button", { name: "Create workspace" }).click();
  }
}
