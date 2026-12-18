import { test, expect } from "../fixtures.js"

test.describe("loadCanvas", () => {
  test("should connect to the server", async ({ page }) => {
    await expect(page.getByText("Connected", { exact: true })).toBeVisible()
  })
})
