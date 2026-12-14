import { expect, test } from "@playwright/test";

test("reconcile, inspect evidence, review, and export", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Run analysis" }).click();
  await expect(page.getByRole("heading", { name: "Potential exception" })).toBeVisible();
  await page.getByRole("button", { name: "Invoice · page 1" }).click();
  const invoice = await page.locator("iframe").getAttribute("src");
  expect(invoice).toMatch(/^\/api\/runs\/.+\/invoice.pdf#page=1$/);
  const invoiceResponse = await page.request.get(invoice!.split("#")[0]);
  expect(invoiceResponse.headers()["content-type"]).toContain("application/pdf");
  await page.getByRole("button", { name: "July amendment · page 2" }).click();
  await expect(page.locator("iframe")).toHaveAttribute("src", "/api/contract.pdf#page=2");
  await page.getByLabel("Reviewer key").fill("local-demo-reviewer");
  await page.getByLabel("Reason").fill("Approval was recorded after shipment.");
  for (const checkbox of await page.getByRole("checkbox").all()) await checkbox.check();
  await page.getByRole("button", { name: "Save invoice review" }).click();
  await expect(page.getByRole("status")).toHaveText("Review saved.");
  await page.reload();
  await expect(page.getByText("Approval was recorded after shipment.", { exact: false })).toBeVisible();
  const link = await page.getByRole("link", { name: "Download JSON" }).getAttribute("href");
  const pack = await (await page.request.get(link!)).json();
  expect(pack.review.decision).toBe("Confirm exception");
  expect(pack.evidence.clause.page).toBe(2);
});

test("the app discloses external evaluation results and ingestion limitations", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Real-document evaluation" }).click();
  await expect(page.getByRole("heading", { name: "External real-document evaluation" })).toBeVisible();
  await expect(page.getByText("Label accuracy: 75%. Macro-F1: 0.746.")).toBeVisible();
  const metrics = await (await page.request.get("/api/evaluation")).json();
  expect(metrics.samples).toBe(12);
  expect(metrics.extraction.matchedHumanSpans).toBe(11);
});
