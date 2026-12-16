// ATC-18: prompt -> generated blueprint -> Approve and build -> the generated site shows in the Preview tab.
import { expect, test } from "@playwright/test";
import { signUp } from "../support/auth";

const PROMPT =
  "Build a booking app for a small yoga studio: classes, instructors, members who book and cancel spots, and an admin who manages the schedule.";

test.describe("ATC-18 prompt to a live site preview", () => {
  // Blueprint and site build call real models and a real Daytona sandbox, so give them room.
  test.setTimeout(720_000);

  test("creates a project, approves the blueprint and shows the built site", async ({ page }) => {
    await signUp(page);

    // Create a project from the workspace dashboard.
    await page.getByRole("button", { name: "New project" }).click();
    await page.getByLabel("Project name").fill("Yoga Studio Booking");
    await page.getByRole("button", { name: "Create project" }).click();
    await expect(page).toHaveURL(/\/w\/[^/]+\/p\/[^/]+/);

    // Submit the idea to Byte.
    await page.getByRole("textbox", { name: "Message" }).fill(PROMPT);
    await page.getByRole("button", { name: "Send" }).click();

    // A ready blueprint is announced in the chat and can be approved from the Preview tab.
    await expect(page.getByText(/Blueprint v\d+ is ready/)).toBeVisible({ timeout: 240_000 });
    await expect(page.getByRole("tab", { name: "Preview" })).toHaveAttribute("aria-selected", "true");
    const approve = page.getByRole("button", { name: "Approve and build" }).first();
    await expect(approve).toBeEnabled();
    await approve.click();

    // The build runs, then the generated site appears in the preview iframe.
    await expect(page.getByRole("heading", { name: "Building your site" })).toBeVisible();
    const frame = page.frameLocator('iframe[title="Site preview"]');
    await expect(frame.locator("h1, h2").first()).toBeVisible({ timeout: 420_000 });
  });
});
