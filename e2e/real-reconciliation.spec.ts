import { expect, test } from "@playwright/test";

test("the original-invoice workspace reads the SQL snapshot and preserves unresolved linkage", async ({ page }) => {
  const response = await page.request.get("/api/real-reconciliation");
  if (response.status() === 404) {
    // Fresh CI has no redistributed public source files or imported snapshot.
    await page.goto("/real-reconciliation");
    await expect(page.getByRole("heading", { name: "No original invoice reconciliation is available yet." })).toBeVisible();
    return;
  }
  expect(response.ok()).toBe(true);
  const report = await response.json();
  expect(report.importedPostings).toBe(3);
  expect(report.signedOff).toBe(false);
  expect(report.unresolvedLinkage).toBe(2);
  const ankura = report.invoices.find((item: { invoice: { reference: string } }) => item.invoice.reference === "CI-130582");
  expect(ankura.invoice.amountCents).toBe(7604450);
  expect(ankura.candidates[0].check).toBe("341947");
  expect(ankura.findings.map((item: { code: string }) => item.code)).toContain("payment_date");
  await page.goto("/");
  await page.getByRole("link", { name: "Original invoice reconciliation" }).click();
  await expect(page.getByRole("heading", { name: "Invoice CI-130582", exact: true })).toBeVisible();
  await expect(page.getByText("341947", { exact: true })).toBeVisible();
  await expect(page.getByText("This snapshot remains unsigned", { exact: false })).toBeVisible();
  const invoiceLinks = page.getByRole("link", { name: "Original invoice · page 51" });
  await expect(invoiceLinks).toHaveAttribute("href", `${report.source.invoiceUrl}#page=51`);
  const download = page.getByRole("link", { name: "Download persisted evidence snapshot" });
  await expect(download).toHaveAttribute("href", "/api/real-reconciliation");
});
