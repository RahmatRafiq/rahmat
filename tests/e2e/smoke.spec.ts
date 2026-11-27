import { test, expect } from "./fixtures";

test("GET /en has an h1", async ({ page }) => {
  await page.goto("/en");
  await expect(page.locator("h1").first()).toBeVisible();
});
