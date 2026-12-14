import { expect, test } from "vitest";
import { candidateFingerprint, realThreadId } from "../src/real-workflow.js";
const posting = { supplier: "Test supplier", date: "2025-01-01", check: "A", amountCents: 10000,
  project: "TEST", page: 1, invoiceReference: null };
test("source comparison ignores row order but preserves monetary and identity differences", () => {
  const second = { ...posting, check: "B" };
  expect(candidateFingerprint([posting, second])).toBe(candidateFingerprint([second, posting]));
  expect(candidateFingerprint([posting])).not.toBe(candidateFingerprint([{ ...posting, amountCents: 10001 }]));
  expect(candidateFingerprint([posting])).not.toBe(candidateFingerprint([{ ...posting, check: "other" }]));
});
test("workflow identity separates invoice references and source snapshots", () => {
  expect(realThreadId("snapshot", "A:B")).not.toBe(realThreadId("snapshot:A", "B"));
  expect(realThreadId("snapshot", "A")).not.toBe(realThreadId("snapshot", "B"));
});
