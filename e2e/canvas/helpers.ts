import { expect, type Page } from "@playwright/test"

export const waitUntilConnected = async (page: Page) => {
  await expect(page.getByText("Connected", { exact: true })).toBeVisible()
}
