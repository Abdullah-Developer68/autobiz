// ATC-18: prompt -> generated blueprint -> approve (preview step is out of scope in the 30% build).
import { expect, test } from "@playwright/test";
import { signUp } from "../support/auth";

const PROMPT =
  "Build a booking app for a small yoga studio: classes, instructors, members who book and cancel spots, and an admin who manages the schedule.";

test.describe("ATC-18 prompt to approved blueprint", () => {
  // The agent run calls a real LLM, so give it room.
  test.setTimeout(240_000);

  test("creates a project, generates a blueprint and approves it", async ({ page }) => {
    await signUp(page);

    // Create a project from the workspace dashboard.
    await page.getByRole("button", { name: "New project" }).click();
    await page.getByLabel("Project name").fill("Yoga Studio Booking");
    await page.getByRole("button", { name: "Create project" }).click();
    await expect(page).toHaveURL(/\/w\/[^/]+\/p\/[^/]+/);

    // Submit the idea to Byte.
    await page.getByRole("textbox", { name: "Message" }).fill(PROMPT);
    await page.getByRole("button", { name: "Send" }).click();

    // Wait for the generated blueprint.
    const blueprint = page.getByRole("region", { name: "Blueprint" });
    await expect(blueprint).toBeVisible({ timeout: 180_000 });
    await expect(blueprint.getByTestId("blueprint-status")).toHaveText(/ready for review|draft/i, {
      timeout: 180_000,
    });

    // Approve and check the status changes.
    await page.getByRole("button", { name: "Approve blueprint" }).click();
    await expect(blueprint.getByTestId("blueprint-status")).toHaveText(/approved/i);
  });
});
