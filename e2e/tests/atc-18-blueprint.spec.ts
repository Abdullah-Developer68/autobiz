// ATC-18: prompt -> Byte plans and builds at once (no approval click) -> the generated site shows in the Preview tab.
import { expect, test } from "@playwright/test";
import { signUp } from "../support/auth";

const PROMPT =
  "Build a booking app for a small yoga studio: classes, instructors, members who book and cancel spots, and an admin who manages the schedule.";

test.describe("ATC-18 prompt to a live site preview", () => {
  // Blueprint and site build call real models and a real Daytona sandbox, so give them room.
  test.setTimeout(720_000);

  test("creates a project and shows the built site without any approval click", async ({ page }) => {
    await signUp(page);

    // Create a project from the workspace dashboard.
    await page.getByRole("button", { name: "New project" }).click();
    await page.getByLabel("Project name").fill("Yoga Studio Booking");
    await page.getByRole("button", { name: "Create project" }).click();
    await expect(page).toHaveURL(/\/w\/[^/]+\/p\/[^/]+/);

    // Submit the idea to Byte.
    await page.getByRole("textbox", { name: "Message" }).fill(PROMPT);
    await page.getByRole("button", { name: "Send" }).click();

    // Byte plans and builds by itself (SPEC 7 item 8); nothing asks for approval.
    await expect(page.getByText("Building the live site now", { exact: false })).toBeVisible({
      timeout: 240_000,
    });
    await expect(page.getByRole("button", { name: /approve/i })).toHaveCount(0);

    // When the site is ready the Preview tab opens on its own and shows it.
    const frame = page.frameLocator('iframe[title="Site preview"]');
    await expect(frame.locator("h1, h2").first()).toBeVisible({ timeout: 420_000 });
    await expect(page.getByRole("tab", { name: "Preview" })).toHaveAttribute("aria-selected", "true");
  });
});
