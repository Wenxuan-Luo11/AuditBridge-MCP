import { expect, test } from "vitest";
import { previewRealReview, reviewEvidenceKey, type RealReport } from "../src/real-review.js";
import { reconcileInvoice } from "../src/real-reconciliation.js";
const invoice = { reference: "TEST-1", supplier: "Test supplier", date: "2025-01-01", dueDate: null,
  amountCents: 10000, currency: "USD" as const, page: 1 };
const postings = [10000, 9900].map((amountCents, index) => ({ supplier: "Test supplier", date: "2025-01-02",
  check: `TEST-${index}`, amountCents, project: "TEST", page: 2, invoiceReference: null }));
const report: RealReport = { id: "test", generatedAt: "test", disclosure: "Synthetic safety test", source: {
  invoiceUrl: "https://example.org/invoice", ledgerUrl: "https://example.org/ledger", invoiceSha256: "a".repeat(64),
  ledgerSha256: "b".repeat(64), scope: "test" }, invoices: [reconcileInvoice(invoice, postings)] };
test("selected-payment preview recomputes amount findings without suppressing linkage uncertainty", () => {
  const preview = previewRealReview(report, "TEST-1", "TEST-1");
  expect(preview.findings.map(finding => finding.code)).toEqual(["linkage", "amount"]);
  expect(preview.findings[1].label).toBe("Potential exception");
  expect(preview.findings[0].reason).toContain("not proof of linkage");
});
test("preview rejects an invoice or payment absent from the source snapshot", () => {
  expect(() => previewRealReview(report, "missing", "TEST-0")).toThrow();
  expect(() => previewRealReview(report, "TEST-1", "unlisted")).toThrow();
  expect(previewRealReview(report, "TEST-1", null).findings.map(finding => finding.code)).toEqual(["linkage"]);
});
test("a prior sign-off is not equivalent after invoice facts or findings change", () => {
  const item = report.invoices[0];
  expect(reviewEvidenceKey(item)).not.toBe(reviewEvidenceKey({ ...item, invoice: { ...item.invoice, amountCents: 9999 } }));
  expect(reviewEvidenceKey(item)).not.toBe(reviewEvidenceKey({ ...item, findings: [...item.findings,
    { code: "new_issue", label: "Potential exception", reason: "New evidence needs review." }] }));
});
test("unchanged source evidence remains equivalent when payment candidates are reordered", () => {
  const item = report.invoices[0];
  expect(reviewEvidenceKey(item)).toBe(reviewEvidenceKey({ ...item, candidates: [...item.candidates].reverse() }));
});
