import { expect, test } from "./fixtures.js"

test("loads the HomePage", async ({ page }) => {
  await expect(page.getByText("BrainWave")).toBeVisible()
})
