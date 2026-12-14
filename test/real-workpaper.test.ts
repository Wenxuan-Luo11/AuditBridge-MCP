import { expect, test } from "vitest";
import { createHash } from "node:crypto";
import { renderRealWorkpaper } from "../src/real-workpaper.js";
import type { RealReport } from "../src/real-review.js";
const report: RealReport = { id: "snapshot-test", generatedAt: "2026-01-01", disclosure: "Synthetic safety test", source: {
  invoiceUrl: "https://example.org/invoice.pdf", ledgerUrl: "https://example.org/ledger.pdf", invoiceSha256: "a".repeat(64),
  ledgerSha256: "b".repeat(64), scope: "test" }, signedOff: false, invoices: [{ invoice: { reference: "TEST-1", supplier: "<script>alert(1)</script>",
    date: "2025-01-01", dueDate: null, amountCents: 10000, currency: "USD", page: 1 }, candidates: [],
    findings: [{ code: "linkage", label: "Review required", reason: "Missing reference" }], status: "awaiting review" }] };
test("pending workpaper is script-free, escaped and contains no editable credentials", () => {
  const html = renderRealWorkpaper(report, []);
  expect(html).toContain("Pending human review");
  expect(html).toContain("&lt;script&gt;");
  expect(html).not.toContain("<script>");
  expect(html).not.toContain("<form");
  expect(html).not.toContain("type=\"password\"");
  expect(html).toContain("No reviewer decision is recorded");
});
test("verified crops are embedded; corrupt crops are omitted with an explicit notice", () => {
  const png = Buffer.from("89504e470d0a1a0a00000000", "hex");
  const crop = { id: "crop", invoice_reference: "TEST-1", metadata: { label: "Amount", page: 1, imageSha256: createHash("sha256").update(png).digest("hex") }, image_png: png };
  expect(renderRealWorkpaper(report, [crop])).toContain("data:image/png;base64,");
  expect(renderRealWorkpaper(report, [{ ...crop, image_png: Buffer.from("corrupt") }])).not.toContain("data:image/png;base64,");
  expect(renderRealWorkpaper(report, [{ ...crop, image_png: Buffer.from("corrupt") }])).toContain("failed integrity verification");
});
test("unsafe source schemes are not exported as executable links", () => {
  const html = renderRealWorkpaper({ ...report, source: { ...report.source, invoiceUrl: "javascript:alert(1)" } }, []);
  expect(html).not.toContain("href=\"javascript:");
});
