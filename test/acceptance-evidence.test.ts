import { expect, test } from "vitest";
import { checkAcceptanceEvidence, type AcceptanceEvidence } from "../src/acceptance-evidence.js";

const candidate: AcceptanceEvidence = {
  invoice: { kind: "original_invoice", sha256: "a".repeat(64), sourceUrl: "https://example.org/invoice.pdf" },
  ledger: { origin: "independent_system", sha256: "b".repeat(64), sourceUrl: "https://example.org/payments.csv", granularity: "transaction" },
  linkage: { invoiceReference: "INV-1", ledgerReference: "row 7", explanation: "Supplier and invoice reference agree.", reviewedBy: "test reviewer" }
};

const bundled = {
  ...candidate,
  invoice: { ...candidate.invoice, sourceUrl: "https://example.org/bundle.pdf#page=2" },
  ledger: { ...candidate.ledger, sha256: candidate.invoice.sha256, sourceUrl: "https://example.org/bundle.pdf#page=1" },
  bundledEvidenceReview: { invoiceIssuer: "Supplier LLC", ledgerIssuer: "County accounts payable",
    invoicePages: [2], ledgerPages: [1], containerPageCount: 3,
    explanation: "Original supplier invoice and separately authored payer remittance share an invoice reference.", reviewedBy: "test source reviewer" }
};

test("independent issuer records may share a publication container after an explicit page-level review", () => {
  expect(checkAcceptanceEvidence(bundled).eligibleForBusinessAcceptance).toBe(true);
});

test("a bundle review cannot legitimize overlapping pages, the same issuer, invalid pages or generated ledger rows", () => {
  expect(checkAcceptanceEvidence({ ...bundled, bundledEvidenceReview: undefined }).eligibleForBusinessAcceptance).toBe(false);
  for (const change of [{ ledgerPages: [2] }, { ledgerIssuer: "supplier llc" }, { ledgerPages: [4] }, { ledgerPages: [0] }, { reviewedBy: "" }]) {
    expect(checkAcceptanceEvidence({ ...bundled, bundledEvidenceReview: { ...bundled.bundledEvidenceReview, ...change } }).eligibleForBusinessAcceptance).toBe(false);
  }
  expect(checkAcceptanceEvidence({ ...bundled, ledger: { ...bundled.ledger, origin: "generated" } }).eligibleForBusinessAcceptance).toBe(false);
});
test("a linked original pair is eligible for subsequent business checks, not automatically passed", () => {
  expect(checkAcceptanceEvidence(candidate)).toEqual({ eligibleForBusinessAcceptance: true, issues: [] });
});
test("a real PDF and CSV payment report do not substitute for an invoice", () => {
  expect(checkAcceptanceEvidence({ ...candidate, invoice: { ...candidate.invoice, kind: "payment_report" } })
    .eligibleForBusinessAcceptance).toBe(false);
});
test("transcribed, generated and aggregate counterpart data fail the strong acceptance standard", () => {
  for (const origin of ["invoice_transcription", "generated", "unknown"] as const)
    expect(checkAcceptanceEvidence({ ...candidate, ledger: { ...candidate.ledger, origin } }).eligibleForBusinessAcceptance).toBe(false);
  expect(checkAcceptanceEvidence({ ...candidate, ledger: { ...candidate.ledger, granularity: "aggregate" } })
    .eligibleForBusinessAcceptance).toBe(false);
});
test("missing provenance or reviewer linkage prevents eligibility", () => {
  expect(checkAcceptanceEvidence({ ...candidate, linkage: undefined }).eligibleForBusinessAcceptance).toBe(false);
  expect(checkAcceptanceEvidence({ ...candidate, ledger: { ...candidate.ledger, sha256: "", sourceUrl: "invalid" } })
    .issues).toHaveLength(2);
});
