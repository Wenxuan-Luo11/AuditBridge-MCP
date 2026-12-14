import { expect, test } from "vitest";
import { locateFieldRegions } from "../src/field-regions.js";
import type { ExtractedPage } from "../src/documents.js";
const page = (texts: string[], confidence: number | null = null): ExtractedPage => ({ number: 1, method: confidence === null ? "native" : "ocr",
  lines: texts, reviewRequired: false, warnings: [], width: 1000, height: 1000,
  words: texts.map((text, index) => ({ text, left: index * 100, top: 100, width: 90, height: 20, confidence })) });
test("financial localization preserves decimal points, signs and numeric boundaries", () => {
  expect(locateFieldRegions(page(["185%"]), "18.5%")).toHaveLength(0);
  expect(locateFieldRegions(page(["1100.00"]), "100.00")).toHaveLength(0);
  expect(locateFieldRegions(page(["-", "$", "100.00"]), "100.00")).toHaveLength(0);
  expect(locateFieldRegions(page(["($", "100.00", ")"]), "100.00")).toHaveLength(0);
  expect(locateFieldRegions(page(["$100.00"]), "100.00")).toHaveLength(1);
});
test("repeated occurrences remain separate instead of silently choosing the first", () => {
  const found = locateFieldRegions(page(["100.00", "100.00"]), "100.00");
  expect(found).toHaveLength(2);
  expect(found.map(match => match.bounds.left)).toEqual([0, 100]);
  expect(found[0].confidence).toBeNull();
});
test("low-confidence OCR positions require review and empty/unlocated fields stay empty", () => {
  expect(locateFieldRegions(page(["18.5%"], 42), "18.5%")[0].reviewRequired).toBe(true);
  expect(locateFieldRegions(page(["Invoice"]), "")).toEqual([]);
  expect(locateFieldRegions({ ...page(["Invoice"]), words: [] }, "Invoice")).toEqual([]);
});
