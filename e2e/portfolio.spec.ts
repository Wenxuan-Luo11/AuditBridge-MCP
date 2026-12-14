import { expect, test } from "@playwright/test";

test("portfolio entry connects the distinct demonstrations and discloses open acceptance", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Portfolio overview", exact: true }).click();
  await expect(page.getByRole("heading", { name: "A five-minute route through the evidence" })).toBeVisible();
  await expect(page.getByText("Full real business acceptance remains open:", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Inspect the charge diagnostic", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Charge interpretation diagnostic", exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Portfolio overview", exact: true }).click();
  await page.getByRole("link", { name: "Inspect evaluation evidence", exact: true }).click();
  await expect(page.getByRole("heading", { name: "External real-document evaluation" })).toBeVisible();
  await page.getByRole("link", { name: "Portfolio overview", exact: true }).click();
  await page.getByRole("link", { name: "Explore synthetic cases", exact: true }).click();
  await expect(page.getByText("Accounts payable · Synthetic demo", { exact: false })).toBeVisible();
});
