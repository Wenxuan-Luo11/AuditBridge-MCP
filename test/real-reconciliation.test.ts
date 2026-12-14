import { expect, test } from "vitest";
import { moneyCents, reconcileInvoice, type RealInvoice, type PaymentPosting } from "../src/real-reconciliation.js";
const invoice: RealInvoice = { reference: "INV-1", supplier: "Example LLC", date: "2025-01-01",
  dueDate: "2025-01-10", amountCents: 10000, currency: "USD", page: 1 };
const posting: PaymentPosting = { supplier: "EXAMPLE LLC", date: "2025-01-20", check: "123456", amountCents: 10000,
  project: "V00001", page: 2, invoiceReference: null };
test("amount agreement cannot resolve multiple supplier postings", () => {
  const result = reconcileInvoice(invoice, [posting, { ...posting, check: "123457", amountCents: 9900 }]);
  expect(result.candidates).toHaveLength(2);
  expect(result.findings.map(item => item.code)).toEqual(["linkage"]);
});
test("a unique supplier candidate exposes amount discrepancy and requires linkage review", () => {
  const result = reconcileInvoice(invoice, [{ ...posting, amountCents: 9900 }]);
  expect(result.findings).toContainEqual(expect.objectContaining({ code: "amount", label: "Potential exception" }));
  expect(result.findings).toContainEqual(expect.objectContaining({ code: "payment_date", label: "Review required" }));
  expect(result.status).toBe("awaiting linkage review");
});
test("an explicit reference selects a payment without relying on its amount", () => {
  const result = reconcileInvoice(invoice, [posting, { ...posting, invoiceReference: "INV-1", check: "123457", amountCents: 9900 }]);
  expect(result.candidates[0].check).toBe("123457");
  expect(result.findings.find(item => item.code === "amount")?.label).toBe("Potential exception");
});
test("money uses integer cents and rejects malformed source values", () => {
  expect(moneyCents("$76,044.50")).toBe(7604450);
  expect(() => moneyCents("76,044.5O")).toThrow();
});
