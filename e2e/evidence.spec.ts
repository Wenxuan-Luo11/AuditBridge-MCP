import { createHash, randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";

test("source-region inspection preserves uncertainty and image provenance", async ({ page }) => {
  const response = await page.request.get("/api/real-reconciliation");
  if (response.status() === 404) {
    await page.goto("/real-reconciliation");
    await expect(page.getByRole("heading", { name: "No original invoice reconciliation is available yet." })).toBeVisible();
    return;
  }
  const report = await response.json();
  await page.goto("/real-reconciliation");
  const section = page.locator("section").filter({ has: page.getByRole("heading", { name: "Invoice CI-130582", exact: true }) });
  const button = section.getByRole("button", { name: "Inspect invoice total value", exact: true });
  await button.click();
  const panel = section.locator("[data-evidence-panel]");
  if (!report.evidenceIndex) {
    await expect(panel).toContainText("Source regions are not indexed.");
  } else {
    await expect(panel.locator("img")).toHaveCount(2);
    await expect(panel).toContainText("repeated or uncertain match");
    const data = await (await page.request.get(`/api/real-reconciliation/${report.id}/invoices/CI-130582/evidence/invoice-total`)).json();
    for (const region of data.regions) {
      expect(region.sourceHash).toBe(report.source.invoiceSha256);
      expect(region.confidence).toBeNull();
      const image = await page.request.get(region.imageUrl);
      expect(image.headers()["content-type"]).toContain("image/png");
      expect(createHash("sha256").update(await image.body()).digest("hex")).toBe(region.imageSha256);
      expect(region.boxes.every((box: { left: number; top: number; width: number; height: number }) =>
        box.left >= -1 && box.top >= -1 && box.left + box.width <= region.imageWidth + 1 && box.top + box.height <= region.imageHeight + 1)).toBe(true);
    }
    await expect.poll(() => panel.locator("img").evaluateAll(images => images.every(image => (image as HTMLImageElement).naturalWidth > 0))).toBe(true);
    await panel.getByRole("button", { name: "Close source evidence" }).click();
    await expect(button).toBeFocused();
    await section.getByRole("button", { name: "Inspect payment row · check 341947", exact: true }).click();
    await expect(panel.locator(".source-box")).toHaveCount(3);
  }
  await panel.getByRole("button", { name: "Close source evidence" }).click();
  await expect(panel).toBeHidden();
});

test("missing or malformed crop IDs never resolve to a file path", async ({ request }) => {
  expect((await request.get("/api/evidence-regions/not-a-uuid/image")).status()).toBe(400);
  expect((await request.get(`/api/evidence-regions/${randomUUID()}/image`)).status()).toBe(404);
});
