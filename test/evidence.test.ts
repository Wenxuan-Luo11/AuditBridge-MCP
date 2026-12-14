import { expect, test } from "vitest";
import { locateEvidence } from "../src/evidence.js";
import { ocrReviewStatus, suspiciousText } from "../src/documents.js";

test("a misread list marker produces a review candidate rather than an exact match", () => {
  const found = locateEvidence([{ number: 4, lines: ["a was independently developed"], method: "ocr",
    reviewRequired: false, warnings: [] }], "d. was independently developed");
  expect(found[0]).toMatchObject({ page: 4, match: "body without list marker", reviewRequired: true });
});
test("unrelated and empty evidence cannot match", () => {
  const page = { number: 1, lines: ["approval is required"], method: "native" as const, reviewRequired: false, warnings: [] };
  expect(locateEvidence([page], "approval is optional")).toEqual([]);
  expect(locateEvidence([page], "")).toEqual([]);
});
test("corrupted mixed-case mappings are flagged", () => {
  expect(suspiciousText(["aQd UeWXUQiQg PaUWV confidential information is corrupted in this text layer."])).toBe(true);
  expect(suspiciousText(["The Recipient shall keep all Confidential Information secure before returning the records."])).toBe(false);
});

test("a low-confidence rate cannot be hidden by high page-average confidence", () => {
  const words = [...Array.from({ length: 100 }, () => ({ confidence: 99 })), { confidence: 42.804054 }];
  expect(ocrReviewStatus(words)).toMatchObject({ reviewRequired: true });
  expect(ocrReviewStatus(words).warnings.join(" ")).toContain("1 OCR word(s)");
  expect(ocrReviewStatus([]).reviewRequired).toBe(true);
  expect(ocrReviewStatus([{ confidence: 98 }]).reviewRequired).toBe(false);
});
