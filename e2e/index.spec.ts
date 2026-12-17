import { test, expect } from "@playwright/test"

test("loads the HomePage", async ({ page }) => {
  await page.goto("/")
  await expect(page.getByText("BrainWave")).toBeVisible()
})
