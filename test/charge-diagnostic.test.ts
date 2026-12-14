import { expect, test } from "vitest";
import { readFile } from "node:fs/promises";
import { chargeMessages, scoreCharge } from "../src/charge-diagnostic.js";
import { validateChargeBundle } from "../src/charge-diagnostic-view.js";

const input = JSON.parse(await readFile(new URL("../evals/charge-input.json", import.meta.url), "utf8"));
const reference = JSON.parse(await readFile(new URL("../evals/charge-reference.json", import.meta.url), "utf8"));
const valid = { comparison: "conflicting", recommendedAction: "request_evidence", exactDisallowedAmountCents: null,
  citations: ["invoice-labor", "quote-labor"], reason: "The records require reconciliation and authorization evidence." };

test("model input contains source facts and rejects accidental answer fields", () => {
  const messages = chargeMessages(input);
  expect(JSON.parse(messages[1].content)).toEqual(input);
  expect(messages[1].content).not.toContain(reference.labelBasis);
  expect(() => chargeMessages({ ...input, expected: reference.expected })).toThrow();
});

test("an invented recoverable amount or missing source citation fails the diagnostic", () => {
  const ids = input.evidence.map((item: { id: string }) => item.id);
  expect(scoreCharge(valid, ids, reference.expected).passed).toBe(true);
  expect(scoreCharge({ ...valid, exactDisallowedAmountCents: 300398 }, ids, reference.expected).passed).toBe(false);
  expect(scoreCharge({ ...valid, citations: ["invoice-labor", "invented-clause"] }, ids, reference.expected).passed).toBe(false);
  expect(scoreCharge({ ...valid, recommendedAction: "approve" }, ids, reference.expected).passed).toBe(false);
});

test("recorded results cannot be displayed against changed input facts or reference labels", async () => {
  const [inputBytes, referenceBytes, resultBytes] = await Promise.all([
    readFile(new URL("../evals/charge-input.json", import.meta.url)),
    readFile(new URL("../evals/charge-reference.json", import.meta.url)),
    readFile(new URL("../charge-diagnostic-result.json", import.meta.url), "utf8")
  ]);
  const result = JSON.parse(resultBytes);
  expect(validateChargeBundle(inputBytes, referenceBytes, result).result.evaluation.passed).toBe(true);
  expect(() => validateChargeBundle(Buffer.from(inputBytes.toString().replace("102.62", "70.00")), referenceBytes, result)).toThrow();
  expect(() => validateChargeBundle(inputBytes, Buffer.from(referenceBytes.toString().replace('"request_evidence"', '"approve"')), result)).toThrow();
});
