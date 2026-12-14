import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
test("the original-source workpaper is standalone, printable and bound to its snapshot", async ({ page }) => {
  expect((await page.request.get(`/api/real-reconciliation/${randomUUID()}/export?format=html`)).status()).toBe(404);
  const response = await page.request.get("/api/real-reconciliation");
  if (response.status() === 404) return;
  const report = await response.json();
  await page.goto("/real-reconciliation");
  const href = await page.getByRole("link", { name: "Open printable audit workpaper" }).getAttribute("href");
  expect(href).toBe(`/api/real-reconciliation/${report.id}/export?format=html`);
  const result = await page.request.get(href!);
  expect(result.headers()["cache-control"]).toBe("no-store");
  const html = await result.text();
  expect(html).not.toContain("<script");
  expect(html).not.toContain("<form");
  expect(html).not.toContain("local-demo-reviewer");
  await page.route("**/*", route => route.abort());
  await page.setContent(html);
  await expect(page.getByRole("heading", { name: "AuditBridge audit workpaper" })).toBeVisible();
  await expect(page.getByText("Pending human review — unsigned items remain", { exact: true })).toBeVisible();
  if (report.evidenceIndex) {
    await expect(page.locator("figure img")).toHaveCount(report.evidenceIndex.regions.length);
    await expect.poll(() => page.locator("img").evaluateAll(images => images.every(image => (image as HTMLImageElement).complete && (image as HTMLImageElement).naturalWidth > 0))).toBe(true);
  }
});
