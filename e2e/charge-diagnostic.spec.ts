import { expect, test } from "@playwright/test";

test("reviewer can inspect a recorded real-source charge diagnostic and return to unsigned invoices", async ({ page, request }) => {
  const sourceState = await request.get("/api/real-reconciliation");
  expect([200, 404]).toContain(sourceState.status());
  await page.goto("/real-reconciliation");
  await page.getByRole("link", { name: "Charge interpretation diagnostic", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Charge interpretation diagnostic", exact: true })).toBeVisible();
  await expect(page.getByText("Recorded live model run", { exact: false })).toBeVisible();
  await expect(page.getByText("Request additional evidence", { exact: true })).toBeVisible();
  await expect(page.getByText("Not established", { exact: true })).toBeVisible();
  await expect(page.locator("#invoice-labor")).toContainText("102.62");
  await expect(page.locator("#quote-labor a")).toHaveAttribute("href", /#page=49$/);
  await expect(page.getByRole("button")).toHaveCount(0);
  const response = await request.get("/api/charge-diagnostic");
  expect(response.status()).toBe(200);
  const diagnostic = await response.json();
  expect(diagnostic.result.evaluation.passed).toBe(true);
  expect(diagnostic.result.prediction.exactDisallowedAmountCents).toBeNull();
  expect(diagnostic.result.eligibleForFullBusinessAcceptance).toBe(false);
  expect(JSON.stringify(diagnostic)).not.toMatch(/MODEL_API_KEY|Bearer /);
  await page.getByRole("link", { name: "Continue invoice review" }).click();
  if (sourceState.status() === 404) {
    await expect(page.getByRole("heading", { name: "No original invoice reconciliation is available yet." })).toBeVisible();
    await page.getByRole("link", { name: "Portfolio overview" }).click();
    await expect(page.getByRole("heading", { name: "A five-minute route through the evidence" })).toBeVisible();
  } else {
    await expect(page.getByRole("heading", { name: "Original invoice reconciliation", exact: true })).toBeVisible();
    const report = await (await request.get("/api/real-reconciliation")).json();
    expect(report.reviews).toHaveLength(0);
    expect(report.signedOff).toBe(false);
  }
});
